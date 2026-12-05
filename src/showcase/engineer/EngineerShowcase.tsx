/**
 * VinylMode Engineering (local only). Compiled into the showcase only when
 * DEV && VITE_ENABLE_ENGINEER_PREVIEW; never part of a deployable build.
 */
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { validateRenderManifest, type EngineRenderManifest } from '../../models/engine';
import { MATERIAL_LABEL, RPM_LABEL } from '../../models/edition';
import { ABControls } from '../ABControls';
import { HttpEngineConnection, engineEndpointAllowed, loadEngineSettings, saveEngineSettings } from '../lib/engineClient';
import { fmtDuration } from '../lib/inspect';
import { useAB } from '../useAB';
import { gates, useShowcase } from '../state';
import { Locked, Page, Pill, Spec } from '../ui';
import { PackUtility } from './PackUtility';

export default function EngineerShowcase() {
  return (
    <div className="v3-eng">
      <nav className="v3-subnav" aria-label="Engineering">
        <NavLink end to="/engineer">VinylCode processing</NavLink>
        <NavLink to="/engineer/review">Technical review</NavLink>
        <NavLink to="/engineer/authorize">Release authorization</NavLink>
        <NavLink to="/engineer/audit">Audit</NavLink>
        <NavLink to="/engineer/pack">Artist pack</NavLink>
      </nav>
      <Routes>
        <Route index element={<Processing />} />
        <Route path="review" element={<Review />} />
        <Route path="authorize" element={<Authorize />} />
        <Route path="audit" element={<Audit />} />
        <Route path="pack" element={<PackUtility />} />
      </Routes>
    </div>
  );
}

function MasterSummary() {
  const { state } = useShowcase();
  const m = state.master!.descriptor;
  return (
    <Spec rows={[
      ['Master', <span className="v3-mono">{m.fileName}</span>],
      ['Format', `${m.container} · ${m.sampleRate ? `${m.sampleRate / 1000} kHz` : '—'} · ${m.bitDepth ?? '—'}-bit · ${m.channels ?? '—'} ch`],
      ['Length', fmtDuration(m.durationSec)],
      ['SHA-256', <span className="v3-mono v3-hash">{m.sha256}</span>],
    ]} />
  );
}

/* ---------------- Step 3: processing ---------------- */

function Processing() {
  const { state } = useShowcase();
  const g = gates(state);
  const [mode, setMode] = useState<'live' | 'manual'>(() => (loadEngineSettings().endpoint ? 'live' : 'manual'));
  if (!g.masterOk) return <Page eyebrow="Step 3 · Engineering" title="VinylCode processing"><Locked>Waiting for the artist to upload a master and confirm their details.</Locked></Page>;
  return (
    <Page eyebrow="Step 3 · Engineering" title="VinylCode processing" lede="The original master goes to the private VinylCode engine; the finished render and the engine's measurements come back. Nothing is processed in this application.">
      <section className="v3-card"><MasterSummary /></section>
      {state.render && (
        <p className="v3-confirmed">
          <Pill tone="good">Render received</Pill> Engine {state.render.manifest.engineVersion} · {state.render.connectivity === 'live' ? 'live connection' : 'manual transfer'} · {new Date(state.render.receivedAt).toLocaleString()}
        </p>
      )}
      <div className="v3-seg v3-seg--wide" role="tablist" aria-label="Engine connection">
        <button type="button" role="tab" aria-selected={mode === 'live'} onClick={() => setMode('live')}>Live engine</button>
        <button type="button" role="tab" aria-selected={mode === 'manual'} onClick={() => setMode('manual')}>Manual transfer</button>
      </div>
      {mode === 'live' ? <LiveEngine /> : <ManualTransfer />}
    </Page>
  );
}

function LiveEngine() {
  const sc = useShowcase();
  const { state } = sc;
  const settings = loadEngineSettings();
  const [endpoint, setEndpoint] = useState(settings.endpoint);
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState<string>();
  const [busy, setBusy] = useState(false);
  const stop = useRef(false);
  useEffect(() => {
    stop.current = false;
    return () => {
      stop.current = true;
    };
  }, []);
  const invalid = endpoint ? engineEndpointAllowed(endpoint) : 'Enter the engine gateway URL.';

  function save() {
    saveEngineSettings(endpoint, token || undefined);
    setToken('');
  }

  async function test() {
    save();
    setBusy(true);
    try {
      const h = await new HttpEngineConnection(endpoint).health();
      setMsg(h.ok ? `Connected${h.engineVersion ? ` · engine ${h.engineVersion}` : ''}.` : 'The engine reported it is not ready.');
    } catch (e) {
      setMsg(`Could not reach the engine: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    save();
    setBusy(true);
    setMsg(undefined);
    const conn = new HttpEngineConnection(endpoint);
    try {
      const { getBlob } = await import('../lib/blobStore');
      const master = await getBlob('master');
      if (!master) throw new Error('The master is not in this browser. Ask the artist to supply it again.');
      const pack = state.pack!;
      const rec = pack.recordings.find((r) => r.id === pack.demonstration.recordingId)!;
      let st = await conn.submit({
        master: state.master!.descriptor,
        recording: { title: rec.title, artist: pack.artist.name, isrc: rec.isrc },
        formatTarget: state.edition ? { size: state.edition.appearance.size, rpm: state.edition.appearance.rpm } : undefined,
      }, master);
      sc.setEngine({ connectivity: 'live', jobId: st.jobId, state: st.state, submittedAt: new Date().toISOString(), message: st.message });
      while (!stop.current && st.state !== 'succeeded' && st.state !== 'failed') {
        await new Promise((r) => setTimeout(r, 3000));
        st = await conn.status(st.jobId);
        sc.setEngine({ state: st.state, message: st.message });
      }
      if (st.state === 'failed') throw new Error(st.message ?? 'The engine reported a failure.');
      if (stop.current) return;
      const { manifest, audio } = await conn.fetchRender(st.jobId);
      if (manifest.masterSha256.toLowerCase() !== state.master!.descriptor.sha256) throw new Error('The render was made from a different master (SHA-256 mismatch).');
      await sc.receiveRender(manifest, audio, 'live');
      setMsg('Render received and verified.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="v3-card">
      <h2>Secure engine gateway</h2>
      <p className="v3-muted">Enter the VinylCode gateway on this Mac or your private network. The access token is kept for this browser tab only. Contract: docs/ENGINE_INTERFACE.md.</p>
      <div className="v3-form">
        <label className="v3-field"><span>Gateway URL</span><input value={endpoint} placeholder="https://… or http://localhost:…" onChange={(e) => setEndpoint(e.target.value)} /></label>
        <label className="v3-field"><span>Access token {settings.hasToken && <Pill tone="good">Held for this tab</Pill>}</span><input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder={settings.hasToken ? 'Leave blank to keep' : ''} /></label>
      </div>
      {endpoint && invalid && <p className="v3-error">{invalid}</p>}
      <div className="v3-actions">
        <button type="button" className="v3-btn" disabled={!!invalid || busy} onClick={() => void test()}>Test connection</button>
        <button type="button" className="v3-btn v3-btn--primary" disabled={!!invalid || busy} onClick={() => void submit()}>{busy ? 'Working…' : 'Submit master to VinylCode'}</button>
      </div>
      {state.engine.connectivity === 'live' && state.engine.jobId && (
        <p className="v3-fine">Job <span className="v3-mono">{state.engine.jobId}</span> · {state.engine.state}{state.engine.message ? ` · ${state.engine.message}` : ''}</p>
      )}
      {msg && <p className="v3-status" role="status">{msg}</p>}
    </section>
  );
}

function parseTime(s: string): number {
  const t = s.trim();
  if (!t) return NaN;
  if (t.includes(':')) {
    const [m, sec] = t.split(':');
    return Number(m) * 60 + Number(sec);
  }
  return Number(t);
}

function ManualTransfer() {
  const sc = useShowcase();
  const { state } = sc;
  const navigate = useNavigate();
  const [file, setFile] = useState<File>();
  const [f, setF] = useState({ engineVersion: '', profileHandle: '', jobId: '', masterLufs: '', renderLufs: '', start: '', duration: '30', section: '', renderSha: '', notes: '' });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function onManifest(file: File | undefined) {
    if (!file) return;
    try {
      const m = JSON.parse(await file.text()) as Partial<EngineRenderManifest>;
      setF((x) => ({
        ...x,
        engineVersion: m.engineVersion ?? x.engineVersion,
        profileHandle: m.profileHandle ?? x.profileHandle,
        jobId: m.jobId ?? x.jobId,
        masterLufs: m.loudness?.masterLufs?.toString() ?? x.masterLufs,
        renderLufs: m.loudness?.renderLufs?.toString() ?? x.renderLufs,
        start: m.audition?.startSec?.toString() ?? x.start,
        duration: m.audition?.durationSec?.toString() ?? x.duration,
        section: m.audition?.section ?? x.section,
        renderSha: m.render?.sha256 ?? x.renderSha,
        notes: m.notes ?? x.notes,
      }));
      setErrors([]);
    } catch {
      setErrors(['That manifest is not valid JSON.']);
    }
  }

  async function importRender() {
    if (!file) return setErrors(['Choose the rendered audio file.']);
    setBusy(true);
    try {
      const { sha256 } = await import('../lib/inspect');
      const actual = await sha256(file);
      const manifest: EngineRenderManifest = {
        jobId: f.jobId || `manual-${Date.now()}`,
        engineVersion: f.engineVersion.trim(),
        profileHandle: f.profileHandle.trim(),
        masterSha256: state.master!.descriptor.sha256,
        render: { fileName: file.name, sha256: (f.renderSha.trim() || actual).toLowerCase() },
        loudness: { masterLufs: parseFloat(f.masterLufs), renderLufs: parseFloat(f.renderLufs) },
        audition: { startSec: parseTime(f.start), durationSec: Number(f.duration), section: f.section.trim() || undefined },
        notes: f.notes.trim() || undefined,
      };
      const errs = validateRenderManifest(manifest);
      if (f.renderSha.trim() && f.renderSha.trim().toLowerCase() !== actual) errs.push('The file does not match the SHA-256 in the engine manifest.');
      const len = state.master!.descriptor.durationSec;
      if (len && manifest.audition.startSec + manifest.audition.durationSec > len + 0.5) errs.push('The audition runs past the end of the recording.');
      setErrors(errs);
      if (errs.length) return;
      await sc.receiveRender(manifest, file, 'manual_transfer');
      navigate('/engineer/review');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="v3-card">
      <div className="v3-row"><h2>Manual transfer</h2><Pill tone="warn">Not a live engine connection</Pill></div>
      <p className="v3-muted">Import a genuine VinylCode render produced in the private R&amp;D environment from this exact master. Loudness and the audition passage must come from the engine; this application does not measure audio.</p>
      <div className="v3-form">
        <label className="v3-field"><span>Rendered audio</span><input type="file" accept=".wav,.aif,.aiff,.flac" onChange={(e) => setFile(e.target.files?.[0])} /></label>
        <label className="v3-field"><span>Engine manifest (JSON, optional)</span><input type="file" accept=".json,application/json" onChange={(e) => void onManifest(e.target.files?.[0])} /></label>
        <label className="v3-field"><span>Engine version</span><input value={f.engineVersion} onChange={set('engineVersion')} /></label>
        <label className="v3-field"><span>Profile handle (opaque)</span><input value={f.profileHandle} onChange={set('profileHandle')} /></label>
        <label className="v3-field"><span>Master loudness (LUFS, engine-measured)</span><input inputMode="decimal" value={f.masterLufs} onChange={set('masterLufs')} /></label>
        <label className="v3-field"><span>Render loudness (LUFS, engine-measured)</span><input inputMode="decimal" value={f.renderLufs} onChange={set('renderLufs')} /></label>
        <label className="v3-field"><span>Audition start (m:ss)</span><input value={f.start} onChange={set('start')} placeholder="1:12" /></label>
        <label className="v3-field"><span>Audition section</span><input value={f.section} onChange={set('section')} placeholder="chorus, bridge…" /></label>
        <label className="v3-field"><span>Render SHA-256 from the engine (recommended)</span><input className="v3-mono" value={f.renderSha} onChange={set('renderSha')} /></label>
      </div>
      {errors.length > 0 && <ul className="v3-error" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className="v3-actions">
        <button type="button" className="v3-btn v3-btn--primary" disabled={busy || !file} onClick={() => void importRender()}>{busy ? 'Verifying…' : 'Import render'}</button>
      </div>
    </section>
  );
}

/* ---------------- Step 4: technical review ---------------- */

const CHECKS = [
  'Listened to the complete render against the original',
  'No clicks, dropouts, distortion or artefacts heard',
  'Timing and length align with the original master',
  'Render made from this exact master (SHA-256 match)',
  'Audition passage is representative of the song',
];

function Review() {
  const sc = useShowcase();
  const { state } = sc;
  const g = gates(state);
  const ab = useAB(false);
  const [checks, setChecks] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  if (!state.render) return <Page eyebrow="Step 4 · Engineering" title="Technical review"><Locked>No render yet. Process the master in step 3.</Locked></Page>;
  const r = state.render;
  const m = r.manifest;
  const shaOk = m.masterSha256.toLowerCase() === state.master?.descriptor.sha256;
  const delta = m.loudness.renderLufs - m.loudness.masterLufs;
  return (
    <Page eyebrow="Step 4 · Engineering" title="Technical review" lede="Engineering approval covers technical and sonic standards. It is separate from, and never replaces, the artist's approval.">
      <div className="v3-grid2">
        <section className="v3-card">
          <div className="v3-row"><h2>Render</h2><Pill tone={r.connectivity === 'live' ? 'good' : 'warn'}>{r.connectivity === 'live' ? 'Live VinylCode' : 'Manual transfer'}</Pill></div>
          <Spec rows={[
            ['Engine version', m.engineVersion],
            ['Profile', <span className="v3-mono">{m.profileHandle}</span>],
            ...(m.formatProfileHandle ? [['Format profile', <span className="v3-mono">{m.formatProfileHandle}</span>] as [string, ReactNode]] : []),
            ['Render file', <span className="v3-mono">{m.render.fileName}</span>],
            ['Render SHA-256', <span className={`v3-mono v3-hash${r.shaMatches ? '' : ' is-bad'}`}>{r.renderSha}{r.shaMatches ? '' : ' (does not match manifest)'}</span>],
            ['Source master', shaOk ? <Pill tone="good">SHA-256 matches</Pill> : <Pill tone="warn">Mismatch</Pill>],
            ['Loudness (engine)', `Original ${m.loudness.masterLufs.toFixed(1)} LUFS · VinylMode ${m.loudness.renderLufs.toFixed(1)} LUFS (${delta >= 0 ? '+' : ''}${delta.toFixed(1)} LU)`],
            ['Audition', `${fmtDuration(m.audition.startSec)}–${fmtDuration(m.audition.startSec + m.audition.durationSec)}${m.audition.section ? ` · ${m.audition.section}` : ''}`],
            ['Presentation', <span className="v3-mono v3-hash">{r.presentationHash}</span>],
          ]} />
          {m.notes && <p className="v3-muted">Engine notes: {m.notes}</p>}
        </section>
        <section className="v3-card">
          <h2>Listen</h2>
          <ABControls ab={ab} />
          {ab.sampleRate && state.master?.descriptor.sampleRate && ab.sampleRate !== state.master.descriptor.sampleRate && (
            <p className="v3-warn">This Mac's audio output runs at {ab.sampleRate / 1000} kHz; the browser resamples the {state.master.descriptor.sampleRate / 1000} kHz files for playback. The files are unchanged.</p>
          )}
        </section>
      </div>

      <section className="v3-card">
        <h2>Decision</h2>
        {g.engOk ? (
          <p className="v3-confirmed"><Pill tone="good">Engineering approved</Pill> {new Date(state.engineering!.at).toLocaleString()} · bound to this presentation</p>
        ) : (
          <>
            {state.engineering?.decision === 'rejected' && <p className="v3-warn">Rejected. Re-process and import a new render.</p>}
            <ul className="v3-checks">
              {CHECKS.map((c) => (
                <li key={c}><label><input type="checkbox" checked={checks.includes(c)} onChange={(e) => setChecks(e.target.checked ? [...checks, c] : checks.filter((x) => x !== c))} /><span>{c}</span></label></li>
              ))}
            </ul>
            <label className="v3-field"><span>Engineering notes</span><textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
            <div className="v3-actions">
              <button type="button" className="v3-btn v3-btn--primary" disabled={checks.length < CHECKS.length || !shaOk || !r.shaMatches} onClick={() => sc.engineeringDecision('approved', checks, notes)}>Approve for artist audition</button>
              <button type="button" className="v3-btn" onClick={() => sc.engineeringDecision('rejected', checks, notes)}>Reject</button>
            </div>
          </>
        )}
      </section>
    </Page>
  );
}

/* ---------------- Release authorization ---------------- */

function Authorize() {
  const sc = useShowcase();
  const { state } = sc;
  const g = gates(state);
  const rows: [string, boolean][] = [
    ['Engineering approval (current presentation)', g.engOk],
    ['Artist approval (same presentation)', g.artistOk],
    ['Edition confirmed by the artist', g.editionOk],
  ];
  const ready = rows.every(([, ok]) => ok);
  return (
    <Page eyebrow="Engineering" title="Release authorization" lede="Publication needs both approvals on the same presentation, a confirmed edition and this authorization. Processing alone never publishes.">
      <ul className="v3-gates">
        {rows.map(([l, ok]) => <li key={l} className={ok ? 'is-ok' : ''}><span aria-hidden="true">{ok ? '✓' : '○'}</span>{l}</li>)}
      </ul>
      {state.edition && (
        <p className="v3-muted">{state.edition.name} · {state.edition.appearance.size}″ · {RPM_LABEL[state.edition.appearance.rpm]} RPM · {MATERIAL_LABEL[state.edition.appearance.material.kind]}</p>
      )}
      {g.authorized ? (
        <p className="v3-confirmed"><Pill tone="good">Authorized</Pill> Available to authorized listeners in the private demonstration.</p>
      ) : (
        <button type="button" className="v3-btn v3-btn--primary" disabled={!ready} onClick={sc.authorize}>Authorize for the private demonstration</button>
      )}
    </Page>
  );
}

function Audit() {
  const { state, reset } = useShowcase();
  const [arm, setArm] = useState(false);
  return (
    <Page eyebrow="Engineering" title="Audit trail" lede="Every decision, in order. Stored in this browser only.">
      <ol className="v3-audit">
        {state.audit.map((a, i) => (
          <li key={i}><time>{new Date(a.at).toLocaleString()}</time><strong>{a.actor}</strong><span>{a.action}</span>{a.detail && <span className="v3-muted">{a.detail}</span>}</li>
        ))}
        {state.audit.length === 0 && <li className="v3-muted">Nothing yet.</li>}
      </ol>
      <div className="v3-actions">
        <button type="button" className="v3-btn" onClick={() => { if (arm) { void reset(true); setArm(false); } else { setArm(true); setTimeout(() => setArm(false), 4000); } }}>
          {arm ? 'Click again to restart (keeps the artist pack)' : 'Restart the journey'}
        </button>
      </div>
    </Page>
  );
}
