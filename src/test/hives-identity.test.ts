import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { RESEARCH_WORDING_VERSION } from '@/lib/aerd-consent-schema';
import { SUPPORTER_TIERS, SUPPORTER_OPEN, WEB_SUPPORT_LINKS } from '@/components/aerd/extras';
import { HEADLINE, SUPPORT_EMAIL } from '@/lib/aerd-data';

const root = process.cwd();
function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else if (/\.(ts|tsx|json|css)$/.test(p)) out.push(p);
  }
  return out;
}
const HIVES_REF = 'hfuhzuwzogycjtwosbck';

describe('HivesDaily identity and backend (conversion pack sections 1 and 2)', () => {
  it('points .env only at the hivesdaily Supabase project', () => {
    const env = readFileSync(join(root, '.env'), 'utf8');
    const refs = [...env.matchAll(/https:\/\/([a-z0-9]+)\.supabase\.co/g)].map(m => m[1]);
    expect(refs.length).toBeGreaterThan(0);
    expect(new Set(refs)).toEqual(new Set([HIVES_REF]));
    for (const line of env.split('\n').filter(l => /PROJECT_ID=/.test(l))) expect(line.split('=')[1]).toBe(HIVES_REF);
    expect(env.toLowerCase()).not.toMatch(/bronc|aerd/);
  });
  it('has no broncdaily or aerdaily Supabase project anywhere in src, and Stripe links only in the web supporter list', () => {
    const offenders = walk(join(root, 'src')).filter(f => !f.endsWith('hives-identity.test.ts')).filter(f => {
      const t = readFileSync(f, 'utf8');
      const stripe = f.includes(join('src', 'test')) ? '' : f.endsWith(join('aerd', 'extras.tsx')) ? t.replace(/WEB_SUPPORT_LINKS:Record<string,string>=\{[^}]*\}/, '') : t;
      return /sptoqrmbcmigohcbdyea|[a-z0-9]{20}\.supabase\.co/.test(t.replaceAll(`${HIVES_REF}.supabase.co`, '')) || /buy\.stripe\.com|checkout\.stripe/.test(stripe);
    });
    expect(offenders).toEqual([]);
  });
  it('uses the exact supporter product ids, store buying on (as AERDaily), and the four live Stripe links on the web', () => {
    expect(SUPPORTER_TIERS.map(t => t.id)).toEqual(['com.hivesdaily.app.supporter.monthly', 'com.hivesdaily.app.supporter.tier499', 'com.hivesdaily.app.supporter.tier999']);
    expect(SUPPORTER_OPEN).toBe(true);
    expect(WEB_SUPPORT_LINKS).toEqual({ '1.99': 'https://buy.stripe.com/dRm8wP28tbqIc6M7zjenS0l', '4.99': 'https://buy.stripe.com/dRm9ATeVf7as0o4dXHenS0m', '9.99': 'https://buy.stripe.com/fZuaEXcN7bqI8UAaLvenS0n', once: 'https://buy.stripe.com/eVq9ATfZjbqI0o4bPzenS0o' });
  });
  it('uses the hives research wording version, headline, bundle id and placeholder support email', () => {
    expect(RESEARCH_WORDING_VERSION).toBe('research-v4-hives-2026-12-18');
    expect(HEADLINE).toBe('Your Daily Chronic Hives Companion.');
    expect(SUPPORT_EMAIL).toBe('help@hivesdaily.com');
    expect(readFileSync(join(root, 'capacitor.config.ts'), 'utf8')).toContain("appId: 'com.hivesdaily.app'");
  });
});

describe('Never sold, never paid access (Matt, 18 Dec 2026; replaces the 10 Dec "no sell wording" rule)', () => {
  it('says data is never sold, in English and French, and nothing anywhere in src says or implies paid access', () => {
    const files = walk(join(root, 'src')).filter(f => !f.includes(join('src', 'test')));
    const all = files.map(f => readFileSync(f, 'utf8')).join('\n');
    expect(all).toContain('Your personal data is never sold.');
    expect(all).toContain('Tes données personnelles ne sont jamais vendues.');
    const offenders = files.filter(f => /may pay|paid access|pay for access|for access to this data|peuvent payer|accès payant/i.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
