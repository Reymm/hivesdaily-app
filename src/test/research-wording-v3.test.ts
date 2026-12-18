// Research wording v3 (10 Dec 2026, Matt) and v4 (18 Dec 2026, Matt: no paid access, never sold, nothing shared until a separate
// de-identified store exists): earlier logs included, notes never shared, shared logs cannot be taken back.
// Anyone whose latest yes was under older wording is asked again and is not shared until they say yes.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { blankProfile, type Store } from '@/lib/aerd-store';
import { answerPopup, answerReask, consentCurrent, needsNewConsent, reaskEligible, markReaskShown, wordingNumber } from '@/lib/aerd-consent';
import { RESEARCH_MIN_WORDING, RESEARCH_WORDING_VERSION } from '@/lib/aerd-consent-schema';

const OLD = 'research-v2-hives-2026-12-01';
function store(): Store {
  const p = { ...blankProfile(), researchAgeBand: 'adult' as const };
  p.country = 'US' as typeof p.country;
  p.researchAgeBand = 'adult';
  return { version: 1, active: p.id, profiles: [p] };
}
const profile = (s: Store) => s.profiles.find((p) => p.id === s.active)!;
/** Someone who said yes under the wording before this one. */
function oldSharer(): Store {
  const s = answerPopup(store(), true);
  return { ...s, consentMeta: { ...s.consentMeta!, wordingVersion: OLD }, consentEvents: s.consentEvents?.map((e) => ({ ...e, wordingVersion: OLD })) };
}

describe('research wording v3', () => {
  it('bumps the wording version once', () => {
    expect(RESEARCH_WORDING_VERSION).toBe('research-v4-hives-2026-12-18');
    expect(wordingNumber(RESEARCH_WORDING_VERSION)).toBe(4);
    expect(wordingNumber(OLD)).toBe(2);
    // v4 only narrows v3 (no paid access, nothing shared yet), so a yes under v3 stays current: nobody is re-asked for a change in their favour.
    expect(RESEARCH_MIN_WORDING).toBe(3);
  });
  it('a yes under the current wording is current and never asked again', () => {
    const s = answerPopup(store(), true);
    expect(consentCurrent(s)).toBe(true);
    expect(needsNewConsent(s)).toBe(false);
    expect(reaskEligible(s, profile(s))).toBe(false);
  });
  it('an old yes is not current: not shared, and asked again once on Home', () => {
    const s = oldSharer();
    expect(s.research?.share).toBe(true);
    expect(consentCurrent(s)).toBe(false);
    expect(needsNewConsent(s)).toBe(true);
    expect(reaskEligible(s, profile(s))).toBe(true);
    const shown = markReaskShown(s);
    expect(reaskEligible(shown, profile(shown))).toBe(false);
    expect(needsNewConsent(shown)).toBe(true); // Settings keeps asking until answered
    expect(shown.consentEvents?.at(-1)).toMatchObject({ type: 'popup_shown', wordingVersion: RESEARCH_WORDING_VERSION });
  });
  it('yes when asked again records a fresh yes under the current wording', () => {
    const s = answerReask(markReaskShown(oldSharer()), true);
    expect(s.consentEvents?.at(-1)).toMatchObject({ type: 'popup_accepted', wordingVersion: RESEARCH_WORDING_VERSION, shareAfter: true });
    expect(consentCurrent(s)).toBe(true);
  });
  it('turning sharing off when asked again stops sharing', () => {
    const s = answerReask(markReaskShown(oldSharer()), false);
    expect(s.research?.share).toBe(false);
    expect(consentCurrent(s)).toBe(false);
    expect(needsNewConsent(s)).toBe(false);
  });
  it('states every decision plainly, in English and French: never sold, never for advertising, de-identified, opt-in, nothing shared yet', () => {
    const src = readFileSync('src/components/aerd/extras.tsx', 'utf8');
    const fr = readFileSync('src/lib/locales/fr-ca-map.json', 'utf8');
    for (const line of [
      'only in de-identified form. Your data is never sold, and it is never shared for advertising.',
      'nothing is shared for research until a separate de-identified research store is in place',
      'Your personal data is never sold.',
      'including the logs you made before you turned sharing on',
      'What is not shared: your own notes',
      'Logs that were already shared cannot be taken back.',
      'including the ones you have already made',
    ]) expect(src).toContain(line);
    for (const line of ['Tes données ne sont jamais vendues', 'seulement sous forme dépersonnalisée', 'Tes données personnelles ne sont jamais vendues', 'avant d’activer le partage', 'tes propres notes', 'ne peuvent pas être repris']) expect(fr).toContain(line);
    // Matt, 18 Dec 2026: no selling data. Nothing may say or imply paid access; the only sale words are the plain "never sold" promises.
    expect(src).not.toMatch(/may pay|paid access|for access to this data/i);
    expect(fr).not.toMatch(/peuvent payer|accès payant/i);
    for (const m of src.match(/[^.>"]*\b(sell|sold)\b[^.<"]*/gi) ?? []) expect(m, m).toMatch(/never (sell|sold)|is never sold/i);
  });
});
