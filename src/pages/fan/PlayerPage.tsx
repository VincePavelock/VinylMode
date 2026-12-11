import { ButtonLink } from '../../components/Button';
import { Disc } from '../../components/Disc';
import { EmptyState } from '../../components/EmptyState';
import { Display, Eyebrow } from '../../components/Typography';
import './PlayerPage.css';

/**
 * Now Playing — empty. Build 02 direction: the record is the hero, no turntable
 * graphic. The playable experience arrives with Build 06. This page performs no
 * audio playback or processing.
 */
export function PlayerPage() {
  return (
    <div>
      <header className="vm-page-head">
        <Eyebrow>Player</Eyebrow>
        <Display>Now Playing</Display>
      </header>
      <EmptyState
        message="Nothing on the platter — choose a record from your shelf to play it here."
        action={
          <ButtonLink to="/" variant="secondary">
            Go to My Shelf
          </ButtonLink>
        }
      >
        <div className="vm-player-empty__disc">
          <Disc appearance={{ size: 12, rpm: 33, material: { kind: 'solid', color: '#141110', finish: 'gloss' } }} />
        </div>
      </EmptyState>
    </div>
  );
}
