import { COPY } from '../../app/copy';
import { ButtonLink } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ArrowRightIcon } from '../../components/Icons';
import { Display, Eyebrow } from '../../components/Typography';
import { WoodShelf } from '../../components/WoodShelf';
import './CollectionPage.css';

/**
 * Collection — My Shelf (home). Build 01 shows the empty walnut shelf only.
 * Owned records (Build 03) will stand on this shelf as spines.
 */
export function CollectionPage() {
  return (
    <div className="vm-collection">
      <header className="vm-page-head">
        <Eyebrow>Collection</Eyebrow>
        <Display>My Shelf</Display>
      </header>

      <div className="vm-collection__wall">
        <WoodShelf label="Your record shelf — empty" />
      </div>

      <EmptyState
        message={COPY.collectionEmpty}
        action={
          <ButtonLink to="/marketplace" icon={<ArrowRightIcon />}>
            {COPY.collectionCta}
          </ButtonLink>
        }
      />
    </div>
  );
}
