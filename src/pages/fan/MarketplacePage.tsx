import { COPY } from '../../app/copy';
import { EmptyState } from '../../components/EmptyState';
import { RecordCrate } from '../../components/RecordCrate';
import { Display, Eyebrow } from '../../components/Typography';

/**
 * Marketplace shell. New releases, curated collections, artist pages, numbered
 * editions and used listings arrive from Build 04 on — populated only by real,
 * artist-published releases.
 */
export function MarketplacePage() {
  return (
    <div>
      <header className="vm-page-head">
        <Eyebrow>Marketplace</Eyebrow>
        <Display>New in the racks</Display>
      </header>
      <EmptyState message={COPY.marketplaceEmpty}>
        <RecordCrate />
      </EmptyState>
    </div>
  );
}
