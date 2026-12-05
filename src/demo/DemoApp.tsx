import { createHashRouter, Outlet, RouterProvider, type RouteObject } from 'react-router-dom';
import { ScrollToTop } from '../components/ScrollToTop';
import { DemoStoreProvider } from './store';
import { PlayerProvider } from './audio/PlayerContext';
import { DemoBanner } from './DemoBanner';
import { DemoFanLayout } from './fan/DemoFanLayout';
import { CollectionDemo } from './fan/CollectionDemo';
import { MarketplaceDemo } from './fan/MarketplaceDemo';
import { ReleaseDemo } from './fan/ReleaseDemo';
import { ArtistPageDemo } from './fan/ArtistPageDemo';
import { PlayerDemo } from './fan/PlayerDemo';
import { ProfileDemo } from './fan/ProfileDemo';
import { DemoArtistLayout } from './artist/DemoArtistLayout';
import { ArtistDashboardDemo } from './artist/ArtistDashboardDemo';
import { ArtistReleasesDemo } from './artist/ArtistReleasesDemo';
import { NewReleaseWizard } from './artist/NewReleaseWizard';
import { AnalyticsDemo } from './artist/AnalyticsDemo';
import { CommerceDemo } from './artist/CommerceDemo';
import { NotFoundPage } from '../pages/NotFoundPage';

function Root() {
  return (
    <>
      <ScrollToTop />
      <DemoBanner />
      <Outlet />
    </>
  );
}

const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      {
        element: <DemoFanLayout />,
        children: [
          { index: true, element: <CollectionDemo /> },
          { path: 'marketplace', element: <MarketplaceDemo /> },
          { path: 'release/:id', element: <ReleaseDemo /> },
          { path: 'artists/:id', element: <ArtistPageDemo /> },
          { path: 'player', element: <PlayerDemo /> },
          { path: 'profile', element: <ProfileDemo /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: 'artist',
        element: <DemoArtistLayout />,
        children: [
          { index: true, element: <ArtistDashboardDemo /> },
          { path: 'releases', element: <ArtistReleasesDemo /> },
          { path: 'new', element: <NewReleaseWizard /> },
          { path: 'analytics', element: <AnalyticsDemo /> },
          { path: 'commerce', element: <CommerceDemo /> },
        ],
      },
      // Engineer demo: local development preview only. Inline so production and
      // shareable demo builds drop it entirely.
      ...(import.meta.env.DEV && import.meta.env.VITE_ENABLE_ENGINEER_PREVIEW === 'true'
        ? [
            {
              path: 'engineer/*',
              lazy: async () => ({ Component: (await import('./engineer/EngineerDemo')).EngineerDemo }),
            } satisfies RouteObject,
          ]
        : []),
    ],
  },
];

const router = createHashRouter(routes);

export function DemoApp() {
  return (
    <DemoStoreProvider>
      <PlayerProvider>
        <RouterProvider router={router} />
      </PlayerProvider>
    </DemoStoreProvider>
  );
}
