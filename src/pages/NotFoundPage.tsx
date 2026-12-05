import { ButtonLink } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { Display, Eyebrow } from '../components/Typography';

export function NotFoundPage() {
  return (
    <div>
      <header className="vm-page-head">
        <Eyebrow>Not found</Eyebrow>
        <Display>This groove ends here</Display>
      </header>
      <EmptyState
        align="start"
        message="We couldn't find that page."
        action={<ButtonLink to="/" variant="secondary">Back to My Shelf</ButtonLink>}
      />
    </div>
  );
}
