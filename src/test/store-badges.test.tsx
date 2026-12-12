// Fleet store badges: websites only, coloured pills in the store layout linked to the real listings, "Coming soon"
// under them until a store is live.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';

let native = false;
vi.mock('@/lib/aerd-reminders', async (importOriginal) => ({ ...(await importOriginal<object>()), isNativeApp: async () => native }));
import { StoreBadges } from '@/components/aerd/store-badges';

const links = { appStore: 'https://apps.apple.com/app/id1', googlePlay: 'https://play.google.com/store/apps/details?id=x' };
const copy = { heading: 'Get the app', appleTop: 'Download on the', appleName: 'App Store', googleTop: 'Get it on', googleName: 'Google Play', comingSoon: 'Coming soon.', soonTop: 'Coming soon' };
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('store badges', () => {
  beforeEach(() => { native = false; });
  it('never render inside the phone app', async () => {
    native = true;
    const { container } = render(<StoreBadges variant="hero" links={links} live={{ appStore: true, googlePlay: true }} copy={copy} />);
    await flush();
    expect(container.innerHTML).toBe('');
  });
  it('while the app is in review: inactive, unlinked pills that say Coming soon, both the same (audit 12 Dec)', async () => {
    render(<StoreBadges variant="hero" links={links} live={{ appStore: false, googlePlay: false }} copy={copy} />);
    await waitFor(() => expect(screen.getByTestId('badges-coming-soon')).toBeTruthy());
    for (const id of ['badge-app-store', 'badge-google-play']) {
      const badge = screen.getByTestId(id);
      expect(badge.tagName).toBe('SPAN');
      expect(badge.getAttribute('href')).toBeNull();
      expect(badge.getAttribute('data-live')).toBe('false');
      expect(badge.textContent).toContain('Coming soon');
    }
  });
  it('light up and link to the listings once live', async () => {
    render(<StoreBadges variant="section" links={links} live={{ appStore: true, googlePlay: true }} copy={copy} />);
    await waitFor(() => expect(screen.getByTestId('badge-app-store').tagName).toBe('A'));
    expect(screen.getByTestId('badge-app-store').getAttribute('href')).toBe(links.appStore);
    expect(screen.getByTestId('badge-google-play').getAttribute('href')).toBe(links.googlePlay);
    expect(screen.queryByTestId('badges-coming-soon')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Get the app' })).toBeTruthy();
  });
  it('stay an unlinked pill with Coming soon until a store has an address, even if flagged live', async () => {
    render(<StoreBadges variant="hero" links={{ ...links, appStore: '' }} live={{ appStore: true, googlePlay: true }} copy={copy} />);
    await waitFor(() => expect(screen.getByTestId('badges-coming-soon')).toBeTruthy());
    expect(screen.getByTestId('badge-app-store').tagName).toBe('SPAN');
  });
  it('sit high on the home page and on About and Supporter', () => {
    const pages = readFileSync('src/components/aerd/pages.tsx', 'utf8');
    expect(pages).toContain('<GetTheApp variant="hero"/>');
    expect(pages.split('<GetTheApp').length - 1).toBe(2);
    expect(readFileSync('src/components/aerd/extras.tsx', 'utf8')).toContain('<GetTheApp/>');
    expect(readFileSync('src/styles.css', 'utf8')).toContain('.store-badge {');
  });
});
