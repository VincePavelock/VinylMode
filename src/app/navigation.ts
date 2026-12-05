import type { ComponentType } from 'react';
import {
  AnalyticsIcon,
  CommerceIcon,
  CrateIcon,
  DashboardIcon,
  DiscIcon,
  ProfileIcon,
  ReleasesIcon,
  SettingsIcon,
  ShelfIcon,
  UploadIcon,
} from '../components/Icons';

export interface NavItem {
  to: string;
  label: string;
  /** Shorter label for the mobile tab bar. */
  shortLabel?: string;
  icon: ComponentType<{ size?: number }>;
  end?: boolean;
}

/**
 * Fan navigation. ORDER IS A PRODUCT DECISION: Collection first (home), then
 * Marketplace, Player, Profile. To reorder, change this array only.
 */
export const FAN_NAV: NavItem[] = [
  { to: '/', label: 'Collection', shortLabel: 'My Shelf', icon: ShelfIcon, end: true },
  { to: '/marketplace', label: 'Marketplace', icon: CrateIcon },
  { to: '/player', label: 'Now Playing', shortLabel: 'Player', icon: DiscIcon },
  { to: '/profile', label: 'Profile', icon: ProfileIcon },
];

export const ARTIST_NAV: NavItem[] = [
  { to: '/artist', label: 'Dashboard', icon: DashboardIcon, end: true },
  { to: '/artist/releases', label: 'My Releases', shortLabel: 'Releases', icon: ReleasesIcon },
  { to: '/artist/upload', label: 'Upload a Release', shortLabel: 'Upload', icon: UploadIcon },
  { to: '/artist/analytics', label: 'Analytics', icon: AnalyticsIcon },
  { to: '/artist/commerce', label: 'Commerce', icon: CommerceIcon },
  { to: '/artist/settings', label: 'Settings', icon: SettingsIcon },
];
