// Matt, 18 Dec 2026: HivesDaily carries no UAS7 anywhere (name, score, formula, bands, 0 to 42, store claims, Learn,
// exports) and no lookalike. It keeps its own daily tracking and a plain weekly view computed only from the person's
// own logs. The banned name is built from parts so this guard is not itself a match in the repo-wide search.
import { describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import dictionary from '@/lib/locales/fr-ca-map.json';
import { blankProfile, exportCsv, parseBackup, weekView, type Check } from '@/lib/aerd-store';
import { reportSummary, weekText } from '@/lib/aerd-report';
import { translate } from '@/lib/aerd-language';

const NAME = ['UA', 'S7'].join('');
const BANNED = new RegExp(`${NAME}|UAS[ -]7|urticaria activity score`, 'i');
// The old score in other words: a named weekly hive score, its 0 to 42 range, its bands, the daily hives plus itch sum.
const LOOKALIKE = /hive score|weekly score|0 to 42|0 à 42|of 42|sur 42|\/42\b|0 to 6 daily|hives plus itch|hive activity|no hives activity|same score (hives )?specialists use|score d’urticaire|score hebdomadaire/i;
const root = process.cwd();
const tracked = execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
  .filter(f => /\.(tsx?|mjs|cjs|js|json|md|html|txt|xml|webmanifest|ya?ml|py|css)$/.test(f))
  .filter(f => !/^(bun\.lock|package-lock\.json)$/.test(f) && f !== 'src/test/hives-no-uas7-2026-12-18.test.ts');
const read = (f: string) => readFileSync(join(root, f), 'utf8');
const ck = (date: string, values: number[], extra: Partial<Check> = {}): Check => ({ id: date, date, values, swelling: [], taken: [], pills: {}, triggers: [], note: '', ...extra });

describe('no UAS7 anywhere in the repo', () => {
  it('no tracked text file names it', () => {
    const hits = tracked.filter(f => BANNED.test(read(f)));
    expect(hits).toEqual([]);
  });
  it('no app, store or doc file keeps the old score in other words', () => {
    const shipped = tracked.filter(f => /^(src\/(?!test\/)|store\/|public\/|index\.html|conversion-pack\.md|README\.md)/.test(f));
    const hits = shipped.filter(f => LOOKALIKE.test(read(f)));
    expect(hits).toEqual([]);
  });
  it('the French map has no key or value for it', () => {
    const fr = dictionary as Record<string, string>;
    expect(Object.entries(fr).filter(([k, v]) => BANNED.test(k + v) || LOOKALIKE.test(k + v))).toEqual([]);
  });
  it('every store localization drops it and carries the Terms link', () => {
    const listing = JSON.parse(read('store/listing.json'));
    for (const l of ['en', 'fr']) {
      const a = listing.appStore[l]; const g = listing.googlePlay[l];
      for (const text of [a.subtitle, a.promotionalText, a.keywords, a.description, g.shortDescription]) { expect(text).not.toMatch(BANNED); expect(text).not.toMatch(LOOKALIKE); }
      expect(a.description).toContain('https://hivesdaily.com/terms');
      expect(a.description).toContain('https://hivesdaily.com/privacy');
      expect(g.fullDescription).toBe(`@appStore.${l}.description`);
    }
  });
});

describe('old data still loads, and exports carry only what was logged', () => {
  it('a backup holding old derived score fields loads, and the fields are dropped from the store and the CSV', () => {
    const p = blankProfile();
    const old = { version: 1, active: p.id, profiles: [{ ...p, weeklyScore: 21, [NAME.toLowerCase()]: { score: 21, band: 'moderate' }, checks: [{ ...ck('2026-11-28', [2, 1, 0, 0, 1, 2, 0, 4]), activity: 3, weeklyScore: 21 }] }] };
    const store = parseBackup(JSON.stringify(old));
    const prof = store.profiles[0]! as Record<string, unknown>;
    expect(prof['weeklyScore']).toBeUndefined();
    expect(prof[NAME.toLowerCase()]).toBeUndefined();
    expect(Object.keys(store.profiles[0]!.checks[0]!)).not.toContain('activity');
    expect(store.profiles[0]!.checks[0]!.values).toEqual([2, 1, 0, 0, 1, 2, 0, 4]);
    const csv = exportCsv(store);
    expect(csv).not.toMatch(/weeklyScore|"activity"|band|score/i);
    expect(csv).not.toMatch(BANNED);
  });
});

describe('the weekly view comes only from your own logs', () => {
  it('is empty with no check-ins, even with reactions, flares and control checks logged', () => {
    const p = blankProfile();
    p.reactions = [{ id: 'r', date: '2026-11-27', type: 'Swelling episode', symptoms: ['Swelling'], cause: 'Not sure', detail: '', duration: 'Minutes', help: [], note: '' }];
    p.controls = [{ id: 'c', date: '2026-11-27', answers: [4, 4, 4, 4] }];
    expect(weekView(p.checks, '2026-11-28')).toMatchObject({ days: 0, hives: null, itch: null, sleep: null, swellingDays: 0 });
  });
  it('changes only when a check-in changes, and reads back each answer as logged', () => {
    const a = [ck('2026-11-28', [3, 0, 1, 2, 0, 2, 0, 4]), ck('2026-11-26', [1, 2, 0, 1, 0, 2, 0, 4])];
    expect(weekView(a, '2026-11-28')).toEqual({ from: '2026-11-22', to: '2026-11-28', days: 2, hives: 2, itch: 1, sleep: 1.5, swellingDays: 1 });
    expect(weekView([a[0]!], '2026-11-28')).toMatchObject({ days: 1, hives: 3, itch: 0, sleep: 2, swellingDays: 1 });
  });
  it('the doctor report lists weeks as days logged and averages, in EN and FR', () => {
    const p = blankProfile(); p.checks = [ck('2026-11-28', [2, 1, 0, 0, 0, 2, 0, 4]), ck('2026-11-27', [1, 1, 0, 0, 0, 2, 0, 4])];
    const r = reportSummary(p, '2026-11-28');
    expect(r.weeks).toHaveLength(1);
    const line = weekText(r.weeks[0]!, x => (x === null ? '—' : x.toFixed(1)));
    expect(line).toBe('2026-11-22 to 2026-11-28: 2 of 7 days logged, average hives 1.5 of 3, average itch 1.0 of 3');
    expect(translate(line, 'fr-CA')).toBe('Du 2026-11-22 au 2026-11-28 : 2 jours sur 7 notés, plaques en moyenne 1.5 sur 3, démangeaisons en moyenne 1.0 sur 3');
    expect(r).toMatchObject({ hives: 1.5, itch: 1 });
    expect(Object.keys(r)).not.toContain('activity');
  });
});
