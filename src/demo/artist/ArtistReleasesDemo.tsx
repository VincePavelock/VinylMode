import { useState } from 'react';
import { fmtDate, releaseById, releasesBy } from '../data';
import { Sleeve } from '../art/Record';
import { useDemo } from '../store';
import { ENGINE_LABEL, S, STAGES, withOverrides, type DemoProduction } from '../production';
import { ARTIST_ID } from './analyticsData';
import { Audition } from './Audition';
import './artist.css';

export function StageTrack({ stage, status }: { stage: number; status: string }) {
  return (
    <ol className="vm-stages" aria-label={`Stage ${stage + 1} of 13: ${STAGES[stage]}`}>
      {STAGES.map((label, i) => (
        <li key={label} className={i < stage || (i === stage && status !== 'revision' && i === 12) ? 'is-done' : i === stage ? `is-current${status === 'revision' ? ' is-warn' : ''}` : ''}
          title={label} />
      ))}
    </ol>
  );
}

function TrackRow({ p }: { p: DemoProduction }) {
  const r = releaseById(p.releaseId);
  const { setEngineer } = useDemo();
  const [open, setOpen] = useState(p.stage === S.audition || p.status === 'revision');
  const [consent, setConsent] = useState(false);
  const t = r.tracks[p.track]!;
  const status =
    p.status === 'revision' ? 'New master requested' :
    p.stage === S.audition ? 'Ready for your approval' :
    p.stage < S.engApproved ? 'With VinylMode Engineering' :
    p.stage >= S.artistApproved ? 'You approved' : STAGES[p.stage];
  return (
    <li className="vm-track-row">
      <button type="button" className="vm-track-row__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="vm-track-row__n">{p.track + 1}</span>
        <span className="vm-track-row__title">{t.title}</span>
        <StageTrack stage={p.stage} status={p.status} />
        <span className={`vm-pill vm-pill--${p.status === 'revision' ? 'warn' : p.stage === S.audition ? 'you' : p.stage >= S.artistApproved ? 'ok' : 'wait'}`}>{status}</span>
      </button>
      {open && (
        <div className="vm-track-row__body">
          <p className="vm-track-row__stage">Stage {p.stage + 1} of 13 · {STAGES[p.stage]} · {ENGINE_LABEL}</p>
          {p.status === 'revision' && (
            <div className="vm-alert">
              <p>{p.note}</p>
              <button type="button" className="vm-button vm-button--secondary" onClick={() => { setEngineer(`${p.id}:stage`, String(S.validated)); setEngineer(`${p.id}:status`, 'in_progress'); }}>
                <span>Upload a new master (simulated)</span>
              </button>
            </div>
          )}
          {p.stage === S.audition && p.status === 'in_progress' && (
            <>
              <Audition music={r.music} track={p.track} section={p.audition.section} start={p.audition.start} title={t.title} />
              <p className="vm-help">VinylMode Engineering has approved the technical presentation. Your approval is separate: it confirms how your recording will be presented to collectors.</p>
              <label className="vm-check">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>I approve this VinylMode presentation of "{t.title}".</span>
              </label>
              <div className="vm-row">
                <button type="button" className="vm-button vm-button--primary" disabled={!consent} onClick={() => setEngineer(`${p.id}:stage`, String(S.artistApproved))}><span>Approve</span></button>
                <button type="button" className="vm-button vm-button--secondary" onClick={() => { setEngineer(`${p.id}:stage`, String(S.processed)); setEngineer(`${p.id}:status`, 'in_progress'); }}><span>Request changes</span></button>
              </div>
            </>
          )}
          {p.stage < S.audition && p.status !== 'revision' && <p className="vm-help">Engineering is reviewing this recording. You'll be asked to audition and approve it next.</p>}
          {p.stage >= S.artistApproved && <p className="vm-help">Approved. Any later engine update creates a new production and comes back to you for review; your approved version never changes silently.</p>}
        </div>
      )}
    </li>
  );
}

export function ArtistReleasesDemo() {
  const { engineer } = useDemo();
  const prods = withOverrides(engineer);
  return (
    <div>
      <header className="vm-console-head">
        <p className="vm-eyebrow">Releases &amp; Production</p>
        <h1 className="vm-display vm-display--md">Your releases</h1>
        <p className="vm-illustrative">Thirteen production stages per recording. Engineering approval and your approval are separate and both required.</p>
      </header>
      {releasesBy(ARTIST_ID).sort((a, b) => b.releaseDate.localeCompare(a.releaseDate)).map((r) => {
        const ps = prods.filter((p) => p.releaseId === r.id);
        const approved = ps.filter((p) => p.stage >= S.artistApproved).length;
        return (
          <section key={r.id} className="vm-panel vm-rel-block">
            <div className="vm-rel-block__head">
              <div className="vm-rel-block__sleeve"><Sleeve release={r} /></div>
              <div>
                <p className="vm-eyebrow">{r.status === 'upcoming' ? `Scheduled · ${fmtDate(r.releaseDate)}` : `Published · ${fmtDate(r.releaseDate)}`}</p>
                <h2 className="vm-display vm-display--sm">{r.title}</h2>
                <p className="vm-help">
                  {r.status === 'upcoming'
                    ? `${approved} of ${r.tracks.length} recordings approved by you. Release authorization follows once every recording is approved.`
                    : `${r.tracks.length} recordings · all 13 stages complete · release authorized`}
                </p>
              </div>
            </div>
            {ps.length > 0 && <ul className="vm-track-rows">{ps.map((p) => <TrackRow key={p.id} p={p} />)}</ul>}
          </section>
        );
      })}
    </div>
  );
}
