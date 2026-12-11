import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { routes } from './router';
import { COPY } from './copy';
import { FAN_NAV, ARTIST_NAV, fanSectionIndex } from './navigation';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

describe('Fan routes', () => {
  it('Collection is home and shows the empty shelf with exact copy', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'My Shelf' })).toBeInTheDocument();
    expect(screen.getByText(COPY.collectionEmpty)).toBeInTheDocument();
    expect(screen.getByRole('figure', { name: /record shelf/i })).toBeInTheDocument();
  });

  it('"Browse the Marketplace" navigates to the Marketplace', async () => {
    const router = renderAt('/');
    await userEvent.click(screen.getByRole('link', { name: COPY.collectionCta }));
    expect(router.state.location.pathname).toBe('/marketplace');
    expect(await screen.findByText(COPY.marketplaceEmpty)).toBeInTheDocument();
  });

  it('Marketplace shows the exact empty-state copy', () => {
    renderAt('/marketplace');
    expect(screen.getByText(COPY.marketplaceEmpty)).toBeInTheDocument();
  });

  it('Player shows the empty Now Playing state', () => {
    renderAt('/player');
    expect(screen.getByRole('heading', { level: 1, name: 'Now Playing' })).toBeInTheDocument();
    expect(document.querySelector('audio')).toBeNull();
  });

  it('Profile shows the exact empty-state copy', () => {
    renderAt('/profile');
    expect(screen.getByText(COPY.profileEmpty)).toBeInTheDocument();
  });

  it('every primary nav item routes to its page', async () => {
    const router = renderAt('/');
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    for (const item of FAN_NAV) {
      await userEvent.click(within(nav).getByRole('link', { name: item.label }));
      expect(router.state.location.pathname).toBe(item.to);
    }
  });

  it('nav order is Now Playing, Collection, Marketplace, Profile (Build 02)', () => {
    expect(FAN_NAV.map((n) => n.to)).toEqual(['/player', '/', '/marketplace', '/profile']);
    expect(FAN_NAV.map((n) => n.label)).toEqual(['Now Playing', 'Collection', 'Marketplace', 'Profile']);
  });

  it('release and artist pages belong to the Marketplace section', () => {
    expect(fanSectionIndex('/release/x')).toBe(2);
    expect(fanSectionIndex('/artists/x')).toBe(2);
    expect(fanSectionIndex('/')).toBe(1);
    expect(fanSectionIndex('/player')).toBe(0);
  });

  it('unknown routes show a not-found page', () => {
    renderAt('/does-not-exist');
    expect(screen.getByText("We couldn't find that page.")).toBeInTheDocument();
  });
});

describe('Artist routes', () => {
  it('Dashboard shows the exact empty-state copy', () => {
    renderAt('/artist');
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByText(COPY.artistEmpty)).toBeInTheDocument();
  });

  it.each(ARTIST_NAV)('$label route renders', ({ to, label }) => {
    renderAt(to);
    expect(screen.getByRole('heading', { level: 1, name: label })).toBeInTheDocument();
  });

  it('upload is not functional in Build 01', () => {
    renderAt('/artist/upload');
    expect(screen.getByRole('button', { name: /start a new release/i })).toBeDisabled();
    expect(document.querySelector('input[type="file"]')).toBeNull();
  });

  it('Analytics is in the Artist navigation and shows no figures', () => {
    expect(ARTIST_NAV.some((n) => n.to === '/artist/analytics')).toBe(true);
    renderAt('/artist/analytics');
    expect(screen.getByText('Your analytics will appear here once your first release is live.')).toBeInTheDocument();
    expect(screen.getByRole('main').textContent).not.toMatch(/\d+(\.\d+)?\s*(plays|sold|listeners|%)/i);
  });
});
