import { createBrowserRouter, Outlet, type RouteObject } from 'react-router-dom';
import { ScrollToTop } from '../components/ScrollToTop';
import { ArtistLayout } from './ArtistLayout';
import { FanLayout } from './FanLayout';
import { CollectionPage } from '../pages/fan/CollectionPage';
import { MarketplacePage } from '../pages/fan/MarketplacePage';
import { PlayerPage } from '../pages/fan/PlayerPage';
import { ProfilePage } from '../pages/fan/ProfilePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import {
  ArtistAnalyticsPage,
  ArtistCommercePage,
  ArtistDashboardPage,
  ArtistReleasesPage,
  ArtistSettingsPage,
  ArtistUploadPage,
} from '../pages/artist/ArtistPages';

function Root() {
  return (
    <>
      <ScrollToTop />
      <Outlet />
    </>
  );
}

export const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      {
        element: <FanLayout />,
        children: [
          { index: true, element: <CollectionPage /> },
          { path: 'marketplace', element: <MarketplacePage /> },
          { path: 'player', element: <PlayerPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: 'artist',
        element: <ArtistLayout />,
        children: [
          { index: true, element: <ArtistDashboardPage /> },
          { path: 'releases', element: <ArtistReleasesPage /> },
          { path: 'upload', element: <ArtistUploadPage /> },
          { path: 'analytics', element: <ArtistAnalyticsPage /> },
          { path: 'commerce', element: <ArtistCommercePage /> },
          { path: 'settings', element: <ArtistSettingsPage /> },
        ],
      },
      // VinylMode Engineer — compiled in ONLY for the local development preview
      // (see lib/engineerAccess.ts). The condition is written inline so the bundler
      // constant-folds it and drops the engineer chunk from production builds;
      // scripts/check-bundle.mjs verifies this.
      ...(import.meta.env.DEV && import.meta.env.VITE_ENABLE_ENGINEER_PREVIEW === 'true'
        ? [
            {
              path: 'engineer/*',
              lazy: async () => ({ Component: (await import('../pages/engineer/routes')).EngineerApp }),
            } satisfies RouteObject,
          ]
        : []),
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(routes);
