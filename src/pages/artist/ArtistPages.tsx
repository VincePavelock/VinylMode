import { COPY } from '../../app/copy';
import { Button, ButtonLink } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ArrowRightIcon } from '../../components/Icons';
import { Display, Eyebrow, Lede } from '../../components/Typography';
import './ArtistPages.css';

/**
 * VinylMode Artist — Build 01 shells. No upload processing, publishing or
 * payments are implemented; those begin in Build 02 behind artist authorization.
 */

function Head({ eyebrow, title, lede }: { eyebrow: string; title: string; lede?: string }) {
  return (
    <header className="vm-artist-head">
      <Eyebrow>{eyebrow}</Eyebrow>
      <Display size="md">{title}</Display>
      {lede && <Lede>{lede}</Lede>}
    </header>
  );
}

const UploadCta = () => (
  <ButtonLink to="/artist/upload" icon={<ArrowRightIcon />}>
    Upload a Release
  </ButtonLink>
);

export function ArtistDashboardPage() {
  return (
    <>
      <Head eyebrow="VinylMode Artist" title="Dashboard" />
      <div className="vm-panel">
        <EmptyState align="start" message={COPY.artistEmpty} action={<UploadCta />} />
      </div>
    </>
  );
}

export function ArtistReleasesPage() {
  return (
    <>
      <Head eyebrow="Catalogue" title="My Releases" />
      <div className="vm-panel">
        <EmptyState align="start" message={COPY.artistEmpty} action={<UploadCta />} />
      </div>
    </>
  );
}

/**
 * The production workflow every release will follow. Shown here so artists see
 * the path ahead; each stage is implemented in later builds.
 */
const WORKFLOW = [
  ['Upload your original master', 'Lossless digital master for each recording.'],
  ['Technical validation', 'Format, sample rate, bit depth and integrity checks.'],
  ['Full-song analysis', 'Every recording is analysed in full.'],
  ['Recording-specific processing', 'Each track receives material-appropriate VinylMode processing — never a universal preset.'],
  ['30-second audition', 'A revealing passage is selected for each recording — a chorus, bridge or climax.'],
  ['Side-by-side comparison', 'Original and VinylMode, synchronised and loudness-matched.'],
  ['Your approval', 'Nothing is published until you authorise the VinylMode presentation.'],
  ['Packaging & scheduled release', 'Your edition is prepared and released on your date.'],
] as const;

export function ArtistUploadPage() {
  return (
    <>
      <Head
        eyebrow="Production"
        title="Upload a Release"
        lede="Every VinylMode release follows the same careful path from your master to your fans."
      />
      <ol className="vm-workflow">
        {WORKFLOW.map(([title, detail], i) => (
          <li key={title} className="vm-workflow__step">
            <span className="vm-workflow__num">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <p className="vm-workflow__title">{title}</p>
              <p className="vm-workflow__detail">{detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="vm-upload-cta">
        <Button disabled aria-describedby="upload-status">
          Start a new release
        </Button>
        <p id="upload-status" className="vm-upload-cta__note">
          Uploads open in the next release of VinylMode Artist.
        </p>
      </div>
    </>
  );
}

function QuietSection({ eyebrow, title, message }: { eyebrow: string; title: string; message: string }) {
  return (
    <>
      <Head eyebrow={eyebrow} title={title} />
      <div className="vm-panel">
        <EmptyState align="start" message={message} />
      </div>
    </>
  );
}

export const ArtistAnalyticsPage = () => (
  <QuietSection eyebrow="Insights" title="Analytics" message="Listening and sales insights will appear here once your first release is live." />
);

export const ArtistCommercePage = () => (
  <QuietSection eyebrow="Commerce" title="Commerce" message="Pricing, editions, pre-orders and payouts will appear here once your first release is live." />
);

export const ArtistSettingsPage = () => (
  <QuietSection eyebrow="Account" title="Settings" message="Artist profile and account settings will appear here once artist sign-in opens." />
);
