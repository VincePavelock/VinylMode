import { Link } from 'react-router-dom';
import { loadEngineSettings } from '../lib/engineClient';
import { gates, useShowcase } from '../state';
import { Locked, Page, Pill } from '../ui';

/** The artist's view of production. Engineering detail stays with engineering. */
export function Status() {
  const { state } = useShowcase();
  const g = gates(state);
  if (!g.masterOk) return <Page eyebrow="Production" title="Production status"><Locked>Upload your master and confirm your details first. <Link to="/artist">Upload a master</Link></Locked></Page>;
  const conn = state.render?.connectivity ?? state.engine.connectivity;
  const rows: [string, boolean, string][] = [
    ['Original master received and fingerprinted', true, 'Kept unmodified'],
    ['Processed by VinylCode', g.rendered, state.render ? `Engine ${state.render.manifest.engineVersion}` : state.engine.state && state.engine.connectivity === 'live' ? `In progress: ${state.engine.state}` : loadEngineSettings().endpoint ? 'Queued for engineering to send to VinylCode' : 'Pending: VinylCode is not connected on this Mac yet. Engineering will connect it, or bring in a genuine VinylCode render'],
    ['Engineering review', g.engOk, state.engineering?.decision === 'rejected' ? 'Returned for re-processing' : g.engOk ? 'Approved' : 'Pending'],
    ['Your 30-second audition', g.artistOk, g.artistOk ? 'Approved by you' : g.engOk ? 'Ready for you' : 'Opens after engineering approval'],
  ];
  return (
    <Page eyebrow="Production" title="Where your record is" lede="Two independent approvals: engineering confirms the technical and sonic standard; you authorise how your music is presented.">
      <ol className="v3-timeline">
        {rows.map(([label, done, note]) => (
          <li key={label} className={done ? 'is-done' : ''}>
            <span className="v3-timeline__dot" aria-hidden="true" />
            <div>
              <strong>{label}</strong>
              <span className="v3-muted">{note}</span>
            </div>
          </li>
        ))}
      </ol>
      {conn && <p><Pill tone={conn === 'live' ? 'good' : 'warn'}>{conn === 'live' ? 'Live VinylCode connection' : 'Manual transfer of a genuine VinylCode render'}</Pill></p>}
      {g.engOk && <Link className="v3-btn v3-btn--primary" to="/artist/audition">Hear your audition</Link>}
    </Page>
  );
}
