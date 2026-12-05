import { EmptyState } from '../../components/EmptyState';
import { Display, Eyebrow, Lede } from '../../components/Typography';
import '../artist/ArtistPages.css';
import './EngineerPages.css';

/**
 * VinylMode Engineer — Build 01 foundation. Reads and writes no data; shows the
 * production architecture and empty states only. Full functionality is Build 02B.
 * The proprietary VinylMode Core service remains the sole source of analysis,
 * processing and rendering; this environment only oversees it.
 */

function Head({ eyebrow, title, lede }: { eyebrow: string; title: string; lede?: string }) {
  return (
    <header className="vm-console-head">
      <Eyebrow>{eyebrow}</Eyebrow>
      <Display size="md">{title}</Display>
      {lede && <Lede>{lede}</Lede>}
    </header>
  );
}

/** The 13-stage production workflow and who acts at each stage. */
const STAGES: [string, string][] = [
  ['Original master uploaded', 'Artist'],
  ['Master validated', 'Core service'],
  ['Complete recording analysed', 'Core service'],
  ['Processing profile established', 'Core service'],
  ['Recording processed', 'Core service'],
  ['Quality control', 'Engineering'],
  ['Engineering approval', 'Engineering'],
  ['30-second artist audition available', 'Core service'],
  ['Artist approval', 'Artist'],
  ['Final assets verified', 'Engineering'],
  ['.vynl record packaged', 'Core service'],
  ['Release authorized', 'Production management'],
  ['Scheduled or published', 'Platform'],
];

export function EngineerDashboardPage() {
  return (
    <>
      <Head eyebrow="VinylMode Engineer" title="Production Control" />
      <div className="vm-panel">
        <EmptyState align="start" message="The production queue is empty — masters appear here as artists upload them." />
      </div>

      <section className="vm-eng-section" aria-labelledby="gates-heading">
        <Display as="h2" size="sm" id="gates-heading">Two independent approvals</Display>
        <div className="vm-eng-gates">
          <div className="vm-eng-gate">
            <Eyebrow as="h3">Engineering approval</Eyebrow>
            <p>Confirms the recording meets VinylMode technical, production and sonic quality standards.</p>
          </div>
          <div className="vm-eng-gate">
            <Eyebrow as="h3">Artist approval</Eyebrow>
            <p>Confirms the artist accepts and authorizes their individualized VinylMode presentation.</p>
          </div>
        </div>
        <p className="vm-eng-rule">
          Neither substitutes for the other. Nothing is published without both, bound to the same presentation,
          plus release authorization. Processing completion never publishes anything on its own.
        </p>
      </section>

      <section className="vm-eng-section" aria-labelledby="workflow-heading">
        <Display as="h2" size="sm" id="workflow-heading">Production workflow</Display>
        <ol className="vm-workflow">
          {STAGES.map(([stage, owner], i) => (
            <li key={stage} className="vm-workflow__step">
              <span className="vm-workflow__num">{String(i + 1).padStart(2, '0')}</span>
              <div className="vm-eng-stage">
                <p className="vm-workflow__title">{stage}</p>
                <p className="vm-workflow__detail">{owner}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="vm-eng-rule">Every stage supports failed, rejected, paused, retry and revision states.</p>
      </section>
    </>
  );
}

function Section({ eyebrow, title, message }: { eyebrow: string; title: string; message: string }) {
  return (
    <>
      <Head eyebrow={eyebrow} title={title} />
      <div className="vm-panel">
        <EmptyState align="start" message={message} />
      </div>
    </>
  );
}

export const EngineerQueuePage = () => (
  <Section eyebrow="Ingestion & processing" title="Production Queue" message="No ingestion or processing jobs yet." />
);
export const EngineerReviewsPage = () => (
  <Section eyebrow="Quality control" title="Engineering Review" message="No recordings are awaiting engineering review." />
);
export const EngineerReleasesPage = () => (
  <Section eyebrow="Release control" title="Release Authorization" message="No releases are awaiting authorization." />
);
export const EngineerEnginePage = () => (
  <Section eyebrow="VinylMode Core" title="Engine Versions" message="No engine versions are registered yet." />
);
export const EngineerAuditPage = () => (
  <Section eyebrow="Audit" title="Audit Log" message="No production activity has been recorded yet." />
);
