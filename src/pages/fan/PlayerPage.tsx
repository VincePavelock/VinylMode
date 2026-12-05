import { ButtonLink } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Turntable } from '../../components/Turntable';
import { Display, Eyebrow } from '../../components/Typography';

/**
 * Now Playing — empty deck. The playable experience (spinning record, tonearm,
 * needle drop, Original ⇄ VinylMode comparison, mini-player) is Build 06.
 * This page performs no audio playback or processing.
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
        <Turntable />
      </EmptyState>
    </div>
  );
}
