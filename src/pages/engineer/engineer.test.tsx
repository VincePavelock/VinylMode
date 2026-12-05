import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { routes } from '../../app/router';
import { EngineerApp } from './routes';
import { ENGINEER_NAV } from '../../app/navigation';
import { AuthProvider } from '../../lib/auth';
import type { ReactElement } from 'react';

const withAuth = (ui: ReactElement) => render(<AuthProvider>{ui}</AuthProvider>);

describe('VinylMode Engineer access', () => {
  it('is not routable in a default build (flag off) — /engineer is not found', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/engineer'] });
    withAuth(<RouterProvider router={router} />);
    expect(await screen.findByText("We couldn't find that page.")).toBeInTheDocument();
    expect(screen.queryByText('Production Control')).toBeNull();
  });

  it('without engineering claims or preview, the gate shows not-found', () => {
    const router = createMemoryRouter([{ path: '/engineer/*', element: <EngineerApp preview={false} /> }], {
      initialEntries: ['/engineer'],
    });
    withAuth(<RouterProvider router={router} />);
    expect(screen.getByText("We couldn't find that page.")).toBeInTheDocument();
  });

  it('in local preview, the dashboard renders with the internal notice and both approvals', () => {
    const router = createMemoryRouter([{ path: '/engineer/*', element: <EngineerApp preview /> }], {
      initialEntries: ['/engineer'],
    });
    withAuth(<RouterProvider router={router} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Production Control' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(/Internal/);
    expect(screen.getByRole('heading', { level: 3, name: 'Engineering approval' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Artist approval' })).toBeInTheDocument();
  });

  it.each(ENGINEER_NAV)('$label renders in preview', ({ to, label }) => {
    const router = createMemoryRouter([{ path: '/engineer/*', element: <EngineerApp preview /> }], {
      initialEntries: [to],
    });
    withAuth(<RouterProvider router={router} />);
    const expected = label === 'Dashboard' ? 'Production Control' : label;
    expect(screen.getByRole('heading', { level: 1, name: expected })).toBeInTheDocument();
  });

  it('is never linked from the Fan or Artist environments', () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/artist'] });
    withAuth(<RouterProvider router={router} />);
    expect(document.querySelector('a[href^="/engineer"]')).toBeNull();
  });
});
