import { COPY } from '../../app/copy';
import { EmptyState } from '../../components/EmptyState';
import { Display, Eyebrow } from '../../components/Typography';
import './ProfilePage.css';

const STATS = ['Records', 'Numbered editions', 'Hours listened'] as const;

/**
 * Profile & Settings shell. Collection statistics, listening history, editions,
 * collector recaps and personalisation arrive in Build 07.
 */
export function ProfilePage() {
  return (
    <div className="vm-profile">
      <header className="vm-page-head">
        <Eyebrow>Profile</Eyebrow>
        <Display>Collector Profile</Display>
      </header>

      <dl className="vm-profile__stats" aria-label="Collection statistics">
        {STATS.map((label) => (
          <div key={label} className="vm-profile__stat">
            <dt>{label}</dt>
            <dd aria-label="none">—</dd>
          </div>
        ))}
      </dl>

      <EmptyState message={COPY.profileEmpty} align="start" />

      <section className="vm-profile__settings" aria-labelledby="settings-heading">
        <Display as="h2" size="sm" id="settings-heading">
          Settings
        </Display>
        <p className="vm-profile__note">Account, listening and privacy settings will appear here once sign-in opens.</p>
      </section>
    </div>
  );
}
