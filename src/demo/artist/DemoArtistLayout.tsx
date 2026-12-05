import { ConsoleLayout } from '../../app/ConsoleLayout';
import type { NavItem } from '../../app/navigation';
import { AnalyticsIcon, CommerceIcon, DashboardIcon, ReleasesIcon, UploadIcon } from '../../components/Icons';
import '../../app/ConsoleLayout.css';

const NAV: NavItem[] = [
  { to: '/artist', label: 'Dashboard', icon: DashboardIcon, end: true },
  { to: '/artist/releases', label: 'Releases & Production', shortLabel: 'Releases', icon: ReleasesIcon },
  { to: '/artist/new', label: 'New Release', shortLabel: 'New', icon: UploadIcon },
  { to: '/artist/analytics', label: 'Analytics', icon: AnalyticsIcon },
  { to: '/artist/commerce', label: 'Commerce', icon: CommerceIcon },
];

/** VinylMode Artist, signed in as the fictional artist Juniper Hale. */
export function DemoArtistLayout() {
  return (
    <ConsoleLayout product="Artist" home="/artist" nav={NAV} navLabel="Artist sections"
      notice={<>Signed in as Juniper Hale · fictional artist · all figures illustrative</>} />
  );
}
