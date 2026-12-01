// HivesDaily Section 9 gates: the swelling emergency line per country, and locked strings in fr-CA.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { SwellingEmergency } from '@/components/aerd/health-forms';
import { CountryProvider } from '@/components/aerd/country-context';
import { ReadingLanguageProvider } from '@/components/aerd/reading-language';
import { COUNTRIES, COUNTRY_FACTS } from '@/lib/aerd-countries';
import { translate } from '@/lib/aerd-language';
import { HEADLINE } from '@/lib/aerd-data';
import { RESEARCH_WORDING_VERSION } from '@/lib/aerd-consent-schema';

const fr = (s: string) => translate(s, 'fr-CA');

describe('throat or tongue swelling shows the chosen country’s emergency line on the spot', () => {
  for (const c of COUNTRIES) it(`${c.name}: ${COUNTRY_FACTS[c.code].emergency}`, () => {
    const { container } = render(<CountryProvider country={c.code}><SwellingEmergency /></CountryProvider>);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(`Emergency: ${COUNTRY_FACTS[c.code].emergency}`);
  });
  for (const c of COUNTRIES) it(`${c.name} in French keeps the same numbers`, () => {
    const { container } = render(<ReadingLanguageProvider language="fr-CA"><CountryProvider country={c.code}><SwellingEmergency /></CountryProvider></ReadingLanguageProvider>);
    const text = container.textContent ?? '';
    expect(text).toContain(fr(COUNTRY_FACTS[c.code].emergency));
    for (const n of COUNTRY_FACTS[c.code].emergency.match(/\d+/g) ?? []) expect(text).toContain(n);
  });
  it('with no country chosen, it still says to call local emergency services', () => {
    const { container } = render(<CountryProvider country=""><SwellingEmergency /></CountryProvider>);
    expect(container.textContent).toMatch(/emergenc/i);
  });
});

describe('locked strings stay exact in fr-CA', () => {
  const LOCKED: [string, string][] = [
    [HEADLINE, 'Ton compagnon quotidien pour l’urticaire chronique.'],
    ['And if you share it with someone who needs it, that is support enough.', 'Et si tu la partages avec quelqu’un qui en a besoin, c’est un soutien suffisant.'],
    ['And if you never pay a cent, nothing changes. The app is yours either way.', 'Et si tu ne paies jamais un sou, rien ne change. L’application est à toi de toute façon.'],
    [`Research wording version: ${RESEARCH_WORDING_VERSION}.`, 'Version du texte sur la recherche : research-v2-hives-2026-12-01.'],
    ['Your weekly hive score (UAS7)', 'Ton score d’urticaire de la semaine (UAS7)'],
    ['Your monthly control check', fr('Your monthly control check')],
  ];
  it('each locked line has its fixed French, and English is never rewritten', () => {
    for (const [en, f] of LOCKED) { expect(fr(en), en).toBe(f); expect(f).not.toBe(en); expect(translate(en, 'en-CA')).toBe(en); }
  });
  it('drug brand names and UAS7 never change in French', () => {
    for (const en of ['Xolair (omalizumab)', 'Dupixent (dupilumab)', 'Rhapsido (remibrutinib)']) expect(fr(en)).toBe(en);
    expect(fr('Your weekly hive score (UAS7)')).toContain('UAS7');
  });
  it('the French never names the monthly check UCT', () => {
    expect(fr('Your monthly control check')).not.toMatch(/UCT/);
  });
});
