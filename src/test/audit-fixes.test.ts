// Fleet audit, 4 December 2026: supporter thank-you dialog, full link-preview addresses, one French register.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SHARE_URL } from '@/lib/aerd-share';

const fr = JSON.parse(readFileSync('src/lib/locales/fr-ca-map.json', 'utf8')) as Record<string, string>;

describe('HivesDaily audit fixes', () => {
  it('a supporter sees a thank-you dialog after a purchase or a restore, in the reading language', () => {
    const extras = readFileSync('src/components/aerd/extras.tsx', 'utf8');
    expect(extras).toContain("if(r==='done'){setTapped(true);setSubscribed(true);setThanks(true);}");
    expect(extras).toContain('if(ok)setThanks(true);');
    expect(extras).toContain('<Dialog open={thanks} onOpenChange={setThanks}>');
    for (const key of ['Thank you.', 'Done', 'Your support keeps these apps free and running, and helps build more for other groups. Share the app with someone who needs it.']) {
      expect(extras).toContain(`readText("${key}")`);
      expect(fr[key], key).toBeTruthy();
    }
  });
  it('link previews use full addresses and shares carry the website', () => {
    const root = readFileSync('src/routes/__root.tsx', 'utf8');
    expect(root).toContain('const SHARE_IMAGE = "https://hivesdaily.com/');
    // og:url and the canonical link are per page now (SEO pass, 11 Dec), built from SITE.
    expect(readFileSync('src/lib/site-seo.ts', 'utf8')).toContain("export const SITE = 'https://hivesdaily.com';");
    expect(SHARE_URL).toBe('https://hivesdaily.com');
    expect(fr['Share this link: ']).toBeTruthy();
  });
  it('French speaks to one person with tu (plural vous for "you and your team" is fine)', () => {
    const singularVous = Object.values(fr).map(v => v.replace(/rendez-vous/gi, '')).filter(v => /\b(votre|vos)\b/i.test(v) || (/\bvous\b/i.test(v) && !/vous aide, toi et/.test(v)));
    expect(singularVous).toEqual([]);
  });
});
