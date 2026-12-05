import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { describeFile, fmtBytes, fmtDuration, isHighResolution } from '../lib/inspect';
import { gates, useShowcase } from '../state';
import { Locked, Page, Pill, Spec } from '../ui';
import { clearPendingMaster, peekPendingMaster } from './Recognise';

export function Master() {
  const sc = useShowcase();
  const { state } = sc;
  const g = gates(state);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [fromPack] = useState(peekPendingMaster);

  if (!g.rightsOk) return <Page eyebrow="Step 2 · Artist" title="Your master"><Locked>Confirm your identity and rights in step 1 first.</Locked></Page>;

  async function use(file: File, source: 'pack' | 'selected', known?: Awaited<ReturnType<typeof describeFile>>) {
    setBusy(true);
    setError(undefined);
    try {
      const d = known ?? (await describeFile(file));
      await sc.setMaster(file, d, source);
      clearPendingMaster();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const m = state.master?.descriptor;
  const rec = state.pack!.recordings.find((r) => r.id === state.pack!.demonstration.recordingId)!;

  return (
    <Page
      eyebrow="Step 2 · Artist"
      title="Your high-resolution master"
      lede={<>Select the authorised master of <strong>{rec.title}</strong>. It's kept unmodified, fingerprinted and stored only in this browser on this Mac until engineering submits it to VinylCode.</>}
    >
      {fromPack && !m && (
        <div className="v3-card v3-found">
          <div>
            <h2>Found in your pack</h2>
            <p className="v3-mono">{fromPack.file.name}</p>
            <p className="v3-muted">{fromPack.descriptor.container} · {fromPack.descriptor.sampleRate ? `${fromPack.descriptor.sampleRate / 1000} kHz` : '—'} · {fromPack.descriptor.bitDepth ?? '—'}-bit · {fmtDuration(fromPack.descriptor.durationSec)}</p>
          </div>
          <button type="button" className="v3-btn v3-btn--primary" disabled={busy} onClick={() => void use(fromPack.file, 'pack', fromPack.descriptor)}>Use this master</button>
        </div>
      )}

      <div className="v3-drop">
        <label className="v3-btn">
          {busy ? 'Fingerprinting…' : m ? 'Replace master' : 'Choose master file'}
          <input type="file" accept=".wav,.aif,.aiff,.flac,audio/wav,audio/aiff,audio/flac" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void use(f, 'selected'); }} />
        </label>
        <p className="v3-fine">WAV, AIFF or FLAC · 24-bit or higher recommended. Replacing the master clears any renders and approvals.</p>
        {error && <p className="v3-error" role="alert">{error}</p>}
      </div>

      {m && (
        <section className="v3-card">
          <div className="v3-row">
            <h2>Original master</h2>
            {isHighResolution(m) ? <Pill tone="good">High resolution</Pill> : <Pill tone="warn">Check resolution</Pill>}
          </div>
          <Spec rows={[
            ['File', <span className="v3-mono">{m.fileName}</span>],
            ['Container', m.container],
            ['Sample rate', m.sampleRate ? `${(m.sampleRate / 1000).toLocaleString()} kHz` : '—'],
            ['Bit depth', m.bitDepth ? `${m.bitDepth}-bit` : '—'],
            ['Channels', m.channels === 2 ? 'Stereo' : m.channels ?? '—'],
            ['Length', fmtDuration(m.durationSec)],
            ['Size', fmtBytes(m.byteLength)],
            ['SHA-256', <span className="v3-mono v3-hash">{m.sha256}</span>],
            ['Stored', `${state.master!.source === 'pack' ? 'From artist pack' : 'Selected on this Mac'} · local only`],
          ]} />
          <div className="v3-actions">
            <button type="button" className="v3-btn v3-btn--primary" onClick={() => navigate('/artist/status')}>Send to engineering</button>
          </div>
        </section>
      )}
    </Page>
  );
}
