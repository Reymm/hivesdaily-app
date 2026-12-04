// The website badges link to this app's REAL store listings (Matt and Muse, 4 December 2026), never a placeholder.
// The App Store address goes in as soon as App Store Connect gives the app its id; until then that pill stays unlinked.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { STORE_LINKS, STORE_LIVE } from '@/components/aerd/get-the-app';

describe('store links', () => {
  it("point at this app's own listings only", () => {
    expect(STORE_LINKS.googlePlay).toBe('https://play.google.com/store/apps/details?id=com.hivesdaily.app');
    expect(STORE_LINKS.appStore).toMatch(/^$|^https:\/\/apps\.apple\.com\/app\/id\d{9,10}$/);
  });
  it('keep Coming soon until the app is live, and the public support page uses the shared badges', () => {
    expect(STORE_LIVE).toEqual({ appStore: false, googlePlay: false });
    expect(readFileSync('src/components/aerd/public-pages.tsx', 'utf8')).toContain("import { GetTheApp as StorePills } from './get-the-app';");
  });
  it('have no example.com placeholder in the badge code', () => {
    for (const f of ['src/components/aerd/get-the-app.tsx', 'src/components/aerd/store-badges.tsx']) expect(readFileSync(f, 'utf8')).not.toMatch(/example\.com/);
  });
});
