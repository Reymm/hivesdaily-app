// Matt, 18 Dec 2026: the optional adult age range sits beside the diagnosis year, as in BroncDaily (8ea75aa).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ADULT_AGE_BANDS, blankProfile, profileSchema } from '@/lib/aerd-store';
const read = (p: string) => readFileSync(resolve(__dirname, '..', '..', p), 'utf8');
const shell = read('src/components/aerd/app-shell.tsx');

describe('optional adult age range beside the diagnosis year', () => {
  it('the profile keeps a listed band, leaves it out when unset, and refuses anything else', () => {
    const base = { ...blankProfile(), year: '2019' };
    expect(profileSchema.parse({ ...base, adultAgeBand: '35-44' }).adultAgeBand).toBe('35-44');
    expect(profileSchema.parse(base).adultAgeBand).toBeUndefined();
    expect(profileSchema.safeParse({ ...base, adultAgeBand: '12' }).success).toBe(false);
    expect([...ADULT_AGE_BANDS]).toEqual(['18-24', '25-34', '35-44', '45-54', '55-64', '65-74', '75+', 'prefer-not-to-say']);
  });
  it('Settings shows it right after the diagnosis year', () => {
    expect(shell).toContain(`...(k==='year'?[<Field key="adult-age-band"`);
  });
  it('English label in the code, clean French in the map', () => {
    expect(shell).toContain('readText("Age range (optional)")');
    const fr = JSON.parse(read('src/lib/locales/fr-ca-map.json')) as Record<string, string>;
    expect(fr['Age range (optional)']).toBe('Tranche d’âge (facultatif)');
    expect(fr['Not set']).toBeTruthy(); expect(fr['Prefer not to say']).toBeTruthy();
  });
});
