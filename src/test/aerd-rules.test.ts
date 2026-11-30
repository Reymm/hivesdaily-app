import { describe, it, expect } from 'vitest';
import { addDays, addProfile, blankProfile, controlDue, controlTotal, dailyActivity, emergencySwelling, parseBackup, uas7, uas7Band, uas7Series, type Check, type Store } from '@/lib/aerd-store';
import { CHECK_FIELDS, CONTROL_QUESTIONS, IDX, TRIGGERS, UAS7_EXPLAINER } from '@/lib/aerd-data';

/** values: hives, itch, swelling, sleep, antihistamine doses, mood, energy, overall */
const ck = (date: string, hives: number, itch: number, extra: Partial<Check> = {}): Check => ({ id: date, date, values: [hives, itch, 0, 0, 1, 2, 0, 4], swelling: [], taken: [], pills: {}, triggers: [], note: '', ...extra });
const week = (end: string, hives: number, itch: number) => Array.from({ length: 7 }, (_, i) => ck(addDays(end, -i), hives, itch));

describe('HivesDaily private profile rules', () => {
  it('supports two profiles and refuses a third', () => { const a = blankProfile(); const b = blankProfile(); const s: Store = { version: 1, active: a.id, profiles: [a] }; const two = addProfile(s, b); expect(two.profiles.length).toBe(2); expect(() => addProfile(two, blankProfile())).toThrow(); });
  it('backs up and restores all health logs through a backup file', () => {
    const a = blankProfile();
    a.checks = [ck('2026-11-21', 2, 3, { values: [2, 3, 1, 2, 4, 1, 3, 2], swelling: ['Lips', 'Throat'], taken: ['t1'], triggers: ['Heat'], note: 'Example' })];
    a.controls = [{ id: 'c', date: '2026-11-20', answers: [1, 2, 3, 4] }];
    a.flares = [{ id: 'f', date: '2026-11-20', symptoms: ['Hives worse'], antibiotic: 'Prednisone 5 days', care: ['Contacted my care team'], note: '' }];
    a.treatments = [{ id: 't1', name: 'Xolair (omalizumab)', kind: 'Injection', days: 28, next: '2026-12-01', dose: '300 mg', reminder: true, time: '08:00', started: '2026-11-01', notes: [{ id: 'n', date: '2026-11-21', text: 'Note' }], history: [] }];
    const s: Store = { version: 1, active: a.id, profiles: [a] };
    expect(parseBackup(JSON.stringify(s))).toEqual(s);
  });
  it('rejects more than two profiles in imported backups', () => { const a = blankProfile(); expect(() => parseBackup(JSON.stringify({ version: 1, active: a.id, profiles: [a, blankProfile(), blankProfile()] }))).toThrow(); });
  it('rejects imported check-in values outside 0 to 10, and control answers outside 0 to 4', () => {
    const a = blankProfile(); a.checks = [ck('2026-11-21', 11, 0)];
    expect(() => parseBackup(JSON.stringify({ version: 1, active: a.id, profiles: [a] }))).toThrow();
    const b = blankProfile(); b.controls = [{ id: 'c', date: '2026-11-21', answers: [5, 0, 0, 0] }];
    expect(() => parseBackup(JSON.stringify({ version: 1, active: b.id, profiles: [b] }))).toThrow();
  });
});

describe('the daily check in (UAS7 diary)', () => {
  it('asks hives and itch on 0 to 3 in plain words with the counts', () => {
    expect(CHECK_FIELDS[IDX.hives]!.options).toHaveLength(4);
    expect(CHECK_FIELDS[IDX.hives]!.options.join(' ')).toMatch(/fewer than 20.*20 to 50.*more than 50/);
    expect(CHECK_FIELDS[IDX.itch]!.options).toHaveLength(4);
    expect(CHECK_FIELDS[IDX.sleep]!.options).toHaveLength(4);
  });
  it('treats up to four antihistamine doses as normal, never as an error', () => {
    const f = CHECK_FIELDS[IDX.antihistamine]!;
    expect(f.options).toEqual(['0', '1', '2', '3', '4 or more']);
    expect(f.help).toMatch(/up to four times/);
    expect(`${f.label} ${f.help}`).not.toMatch(/too many|warning|error|exceed|overdose/i);
  });
  it('offers the pack triggers as chips', () => {
    expect(TRIGGERS).toEqual(['Stress', 'Heat', 'Sweating or exercise', 'Pressure on the skin', 'Tight clothing', 'Alcohol', 'Painkillers (NSAIDs)', 'Infection or illness', 'Not sure']);
  });
  it('flags throat or tongue swelling for the emergency line, and nothing else', () => {
    expect(emergencySwelling(['Throat'])).toBe(true);
    expect(emergencySwelling(['Lips', 'Tongue'])).toBe(true);
    expect(emergencySwelling(['Lips', 'Eyelids', 'Hands', 'Feet', 'Other'])).toBe(false);
    expect(emergencySwelling([])).toBe(false);
  });
});

describe('weekly hive score (UAS7)', () => {
  it('hand check: 7 days of hives 2 and itch 1 is daily 3, weekly 21, band moderate', () => {
    const checks = week('2026-11-28', 2, 1);
    expect(dailyActivity(checks[0]!.values)).toBe(3);
    expect(uas7(checks, '2026-11-28')).toMatchObject({ score: 21, days: 7, partial: false, band: 'moderate' });
  });
  it('uses the standard bands in plain words', () => {
    expect([0, 1, 6, 7, 15, 16, 27, 28, 42].map(uas7Band)).toEqual(['no hives activity', 'well controlled', 'well controlled', 'mild', 'mild', 'moderate', 'moderate', 'severe', 'severe']);
    expect(uas7(week('2026-11-28', 3, 3), '2026-11-28').score).toBe(42);
    expect(uas7(week('2026-11-28', 0, 0), '2026-11-28')).toMatchObject({ score: 0, band: 'no hives activity' });
  });
  it('marks a part week as partial, with no band, and never counts a missed day as zero', () => {
    const three = week('2026-11-28', 2, 1).slice(0, 3);
    expect(uas7(three, '2026-11-28')).toMatchObject({ score: 9, days: 3, partial: true, band: null });
    const gap = week('2026-11-28', 1, 1).filter(c => c.date !== '2026-11-25');
    expect(uas7(gap, '2026-11-28')).toMatchObject({ score: 12, days: 6, partial: true, band: null });
    expect(uas7([], '2026-11-28')).toMatchObject({ score: 0, days: 0, partial: true });
  });
  it('only counts the 7 days ending on the day asked, one check per day', () => {
    const checks = [...week('2026-11-28', 1, 1), ck('2026-11-21', 3, 3), ck('2026-11-29', 3, 3)];
    expect(uas7(checks, '2026-11-28').score).toBe(14);
  });
  it('charts complete weeks only; partial weeks are gaps', () => {
    const s = uas7Series(week('2026-11-28', 2, 1), '2026-11-20', '2026-11-28');
    expect(s.find(x => x.date === '2026-11-28')?.score).toBe(21);
    expect(s.find(x => x.date === '2026-11-27')?.score).toBeNull();
    expect(s).toHaveLength(9);
  });
  it('explains the score in one plain sentence about specialists', () => {
    expect(UAS7_EXPLAINER).toMatch(/same score hives specialists use/);
  });
});

describe('monthly control check', () => {
  it('has four questions scored 0 to 4, total 0 to 16, and is never called UCT', () => {
    expect(CONTROL_QUESTIONS).toHaveLength(4);
    for (const q of CONTROL_QUESTIONS) expect(q.options).toHaveLength(5);
    expect(controlTotal({ answers: [4, 4, 4, 4] })).toBe(16);
    expect(controlTotal({ answers: [0, 1, 2, 3] })).toBe(6);
    expect(JSON.stringify(CONTROL_QUESTIONS)).not.toMatch(/UCT|Urticaria Control Test/i);
  });
  it('is due again 28 days after the last one', () => {
    expect(controlDue([], '2026-11-28')).toBe(true);
    expect(controlDue([{ id: 'a', date: '2026-11-10', answers: [1, 1, 1, 1] }], '2026-11-28')).toBe(false);
    expect(controlDue([{ id: 'a', date: '2026-10-31', answers: [1, 1, 1, 1] }], '2026-11-28')).toBe(true);
  });
});

import { inPeriod as _inPeriod, profileSchema as _ps, blankProfile as _bp } from '@/lib/aerd-store';
describe('cycle tracking', () => {
  it('is off by default', () => { expect(_ps.parse(_bp()).cycleTracking).toBe(false); });
  it('shades days between period start and end', () => {
    const p = [{ start: '2026-11-01', end: '2026-11-05' }];
    expect(_inPeriod(p, '2026-11-03')).toBe(true);
    expect(_inPeriod(p, '2026-11-06')).toBe(false);
  });
});
