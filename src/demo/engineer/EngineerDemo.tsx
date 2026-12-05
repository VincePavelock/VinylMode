import { Link, Route, Routes, useParams } from 'react-router-dom';
import { ConsoleLayout } from '../../app/ConsoleLayout';
import type { NavItem } from '../../app/navigation';
import { AuditIcon, QueueIcon, ReleasesIcon } from '../../components/Icons';
import { artistById, fmtDate, releaseById } from '../data';
import { useDemo } from '../store';
import { AUDIT_BASE, ENGINE_LABEL, S, STAGES, withOverrides, type DemoProduction } from '../production';
import { StageTrack } from '../artist/ArtistReleasesDemo';
import '../../app/ConsoleLayout.css';
import '../artist/artist.css';

/**
 * VinylMode Engineer — demonstration of the private Production Control Center.
 * Compiled in only for the local development preview; never in a shareable build.
 * No processing happens here: stages advance by simulated actions only.
 */
const NAV: NavItem[] = [
  { to: '/engineer', label: 'Production Queue', shortLabel: 'Queue', icon: QueueIcon, end: true },
  { to: '/engineer/releases', label: 'Release Authorization', shortLabel: 'Releases', icon: ReleasesIcon },
  { to: '/engineer/audit', label: 'Audit History', shortLabel: 'Audit', icon: AuditIcon },
];

function useEng() {
  const d = useDemo();
  const prods = withOverrides(d.engineer);
  const log: { at: string; actor: string; action: string }[] = JSON.parse(d.engineer.audit ?? '[]');
  const act = (action: string, changes: Record<string, string>) => {
    for (const [k, v] of Object.entries(changes)) d.setEngineer(k, v);
    const at = new Date().toISOString().slice(0, 16).replace('T', ' ');
    d.setEngineer('audit', JSON.stringify([{ at, actor: 'You (engineer, demo)', action }, ...log]));
  };
  return { prods, log, act };
}

const statusText = (p: DemoProduction) =>
  p.status === 'revision' ? 'New master requested' :
  p.stage === S.processed ? 'Needs QC' :
  p.stage === S.qc ? 'Needs engineering approval' :
  p.stage === S.audition ? 'With artist' :
  p.stage >= S.authorized ? 'Authorized' :
  p.stage >= S.artistApproved ? 'Artist approved' : STAGES[p.stage];

function Queue() {
  const { prods } = useEng();
  const needs = prods.filter((p) => p.status === 'in_progress' && (p.stage === S.processed || p.stage === S.qc || p.stage < S.processed));
  return (
    <div>
      <header className="vm-console-head">
        <p className="vm-eyebrow">Production Control</p>
        <h1 className="vm-display vm-display--md">Production queue</h1>
        <p className="vm-illustrative">{needs.length} recordings need engineering attention · {ENGINE_LABEL}</p>
      </header>
      <div className="vm-table-wrap">
        <table className="vm-table vm-table--rows">
          <thead><tr><th scope="col">Recording</th><th scope="col">Artist</th><th scope="col">Progress</th><th scope="col">Status</th><th scope="col">Submitted</th></tr></thead>
          <tbody>
            {prods.map((p) => {
              const r = releaseById(p.releaseId);
              return (
                <tr key={p.id}>
                  <td><Link to={`/engineer/production/${p.id}`}>{r.tracks[p.track]!.title}</Link><span className="vm-table__sub">{r.title} · track {p.track + 1}</span></td>
                  <td>{artistById(r.artistId).name}</td>
                  <td><StageTrack stage={p.stage} status={p.status} /></td>
                  <td><span className={`vm-pill vm-pill--${p.status === 'revision' ? 'warn' : p.stage >= S.artistApproved ? 'ok' : p.stage === S.audition ? 'wait' : 'you'}`}>{statusText(p)}</span></td>
                  <td>{fmtDate(p.submittedAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Detail() {
  const { id } = useParams();
  const { prods, act } = useEng();
  const p = prods.find((x) => x.id === id);
  if (!p) return <p>Not found. <Link to="/engineer">Back to queue</Link></p>;
  const r = releaseById(p.releaseId);
  const title = r.tracks[p.track]!.title;
  return (
    <div>
      <Link to="/engineer" className="vm-back">← Queue</Link>
      <header className="vm-console-head">
        <p className="vm-eyebrow">{artistById(r.artistId).name} · {r.title} · track {p.track + 1}</p>
        <h1 className="vm-display vm-display--md">{title}</h1>
        <StageTrack stage={p.stage} status={p.status} />
        <p className="vm-illustrative">Stage {p.stage + 1} of 13 · {STAGES[p.stage]} · {ENGINE_LABEL}</p>
      </header>
      <div className="vm-dash-grid">
        <section className="vm-panel">
          <p className="vm-eyebrow">Original master (never modified)</p>
          <dl className="vm-facts">
            {Object.entries(p.specs).map(([k, v]) => <div key={k}><dt>{{ sampleRate: 'Sample rate', bitDepth: 'Bit depth', channels: 'Channels', peak: 'True peak', loudness: 'Loudness', format: 'Format' }[k]}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="vm-help">Engineers listen through server-issued, time-limited links. Masters are never directly readable.</p>
        </section>
        <section className="vm-panel">
          <p className="vm-eyebrow">Quality control</p>
          {p.qc.length === 0 ? <p className="vm-help">QC runs after processing.</p> : (
            <ul className="vm-qc">{p.qc.map((q) => <li key={q.check}><span className={`vm-pill vm-pill--${q.result === 'pass' ? 'ok' : 'warn'}`}>{q.result}</span><span>{q.check}<span className="vm-table__sub">{q.note}</span></span></li>)}</ul>
          )}
        </section>
      </div>
      <section className="vm-panel vm-eng-actions">
        <p className="vm-eyebrow">Actions · simulated</p>
        {p.status === 'revision' && <p className="vm-alert">{p.note} Waiting for the artist's new master.</p>}
        <div className="vm-row">
          {p.stage < S.processed && p.status === 'in_progress' && (
            <button type="button" className="vm-button vm-button--secondary" onClick={() => act(`Advanced "${title}" to Processed (simulated)`, { [`${p.id}:stage`]: String(S.processed) })}><span>Mark processing complete</span></button>
          )}
          {p.stage === S.processed && p.status === 'in_progress' && (
            <button type="button" className="vm-button vm-button--secondary" onClick={() => act(`QC completed for "${title}"`, { [`${p.id}:stage`]: String(S.qc) })}><span>Complete QC</span></button>
          )}
          {p.stage === S.qc && p.status === 'in_progress' && (
            <button type="button" className="vm-button vm-button--primary" onClick={() => act(`Engineering approval recorded for "${title}"; audition sent to artist`, { [`${p.id}:stage`]: String(S.audition) })}><span>Record engineering approval</span></button>
          )}
          {p.stage <= S.qc && p.status === 'in_progress' && (
            <button type="button" className="vm-button vm-button--secondary" onClick={() => act(`Requested a new master for "${title}"`, { [`${p.id}:status`]: 'revision', [`${p.id}:stage`]: String(S.uploaded) })}><span>Request new master</span></button>
          )}
        </div>
        <p className="vm-help">
          Artist approval: {p.stage >= S.artistApproved ? 'recorded by the artist' : p.stage === S.audition ? 'waiting for the artist (try it in the Artist environment)' : 'not yet requested'}.
          Engineering cannot record it for them, and it does not replace engineering approval.
        </p>
      </section>
    </div>
  );
}

function Releases() {
  const { prods, act } = useEng();
  const byRelease = ['cartographer', 'mar-abierto'].map((id) => ({ r: releaseById(id), ps: prods.filter((p) => p.releaseId === id) }));
  return (
    <div>
      <header className="vm-console-head">
        <p className="vm-eyebrow">Production Control</p>
        <h1 className="vm-display vm-display--md">Release authorization</h1>
        <p className="vm-illustrative">A release is authorized only when every recording has both approvals. Processing never publishes anything on its own.</p>
      </header>
      {byRelease.map(({ r, ps }) => {
        const ready = ps.every((p) => p.stage >= S.artistApproved && p.status === 'in_progress');
        const done = ps.every((p) => p.stage >= S.authorized);
        return (
          <section key={r.id} className="vm-panel vm-rel-block">
            <p className="vm-eyebrow">{artistById(r.artistId).name} · scheduled {fmtDate(r.releaseDate)}</p>
            <h2 className="vm-display vm-display--sm">{r.title}</h2>
            <ul className="vm-qc">
              {ps.map((p) => (
                <li key={p.id}>
                  <span className={`vm-pill vm-pill--${p.stage >= S.artistApproved ? 'ok' : 'wait'}`}>{p.stage >= S.engApproved ? 'eng ✓' : 'eng —'} · {p.stage >= S.artistApproved ? 'artist ✓' : 'artist —'}</span>
                  <span>{r.tracks[p.track]!.title}</span>
                </li>
              ))}
            </ul>
            <div className="vm-row">
              <button type="button" className="vm-button vm-button--primary" disabled={!ready || done}
                onClick={() => act(`Release authorization recorded for ${r.title}`, Object.fromEntries(ps.map((p) => [`${p.id}:stage`, String(S.authorized)])))}>
                <span>{done ? 'Authorized' : 'Authorize release'}</span>
              </button>
              {!ready && !done && <p className="vm-help">{ps.filter((p) => p.stage < S.artistApproved).length} recordings still need approvals.</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Audit() {
  const { log } = useEng();
  const rows = [...log, ...[...AUDIT_BASE].reverse()];
  return (
    <div>
      <header className="vm-console-head">
        <p className="vm-eyebrow">Production Control</p>
        <h1 className="vm-display vm-display--md">Audit history</h1>
        <p className="vm-illustrative">Append-only. Every approval, request and authorization is recorded with who and when.</p>
      </header>
      <ol className="vm-provenance">
        {rows.map((e, i) => <li key={i}><span className="vm-provenance__date">{e.at}</span><span>{e.action}<span className="vm-table__sub">{e.actor}</span></span></li>)}
      </ol>
    </div>
  );
}

export function EngineerDemo() {
  return (
    <Routes>
      <Route element={<ConsoleLayout product="Engineer" home="/engineer" nav={NAV} navLabel="Engineer sections"
        notice={<>Internal · local preview only · demonstration data</>} />}>
        <Route index element={<Queue />} />
        <Route path="production/:id" element={<Detail />} />
        <Route path="releases" element={<Releases />} />
        <Route path="audit" element={<Audit />} />
      </Route>
    </Routes>
  );
}
