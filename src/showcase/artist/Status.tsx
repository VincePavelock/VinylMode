import { Link } from 'react-router-dom';
import { gates, useShowcase } from '../state';
import { Locked, Page, Pill } from '../ui';

/** The artist's view of production. Engineering detail stays with engineering. */
export function Status() {
  const { state } = useShowcase();
  const g = gates(state);
  if (!g.masterOk) return <Page eyebrow="Production" title="Production status"><Locked>Supply your master in step 2 first.</Locked></Page>;
  const conn = state.render?.connectivity ?? state.engine.connectivity;
  const rows: [string, boolean, string][] = [
    ['Original master received and fingerprinted', true, 'Kept unmodified'],
    ['Processed by VinylCode', g.rendered, state.render ? `Engine ${state.render.manifest.engineVersion}` : state.engine.state ? `Engine: ${state.engine.state}` : 'Waiting for engineering to submit'],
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
