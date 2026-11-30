import { describe, expect, it } from 'vitest';
import { blankProfile, type Treatment } from '@/lib/aerd-store';
import { PRESETS } from '@/lib/aerd-data';
import { cyclePosition, dailyPills, dueList, infoFor, nextScheduled, ownInfo, presetTreatment, scheduledOn, scheduleText, treatmentSummaries } from '@/lib/aerd-treatments';

const tr = (o: Partial<Treatment>): Treatment => ({ id: o.name ?? 'x', name: 'X', kind: 'Pill', days: 14, next: '2026-11-27', dose: '', reminder: false, time: '09:00', started: '', notes: [], history: [], ...o });

describe('BroncDaily treatment shelf', () => {
  it('presets are the content pack shelf: pills, nebuliser and inhaler, no injections', () => {
    expect(PRESETS.map(p => p.name)).toEqual(['Brinsupri (brensocatib)', 'Azithromycin (long term)', 'Nebulised saline', 'Bronchodilator inhaler', 'Inhaled antibiotic']);
    expect(PRESETS.some(p => /Injection|Clinic IV/.test(p.kind))).toBe(false);
    expect(PRESETS.find(p => p.name.startsWith('Brinsupri'))?.days).toBe(1);
    expect(PRESETS.find(p => p.name.startsWith('Azithromycin'))).toMatchObject({ weekdays: [1, 3, 5] });
    expect(PRESETS.find(p => p.name === 'Inhaled antibiotic')).toMatchObject({ cycle: { on: 28, off: 28 } });
  });
  it('each treatment gets only its own information', () => {
    expect(infoFor('Brinsupri (brensocatib)')?.missed).toMatch(/next one at the normal time the next day/);
    expect(infoFor('Azithromycin (long term)')?.warnings.join(' ')).toMatch(/NTM.*heart tracing.*hearing/);
    expect(infoFor('Nebulised saline')?.key).toBe('saline');
    expect(infoFor('Inhaled antibiotic')?.summary).toMatch(/never self started/);
    expect(infoFor('My own pill')).toBeUndefined();
    expect(infoFor('Nebulised saline')?.missed).toBeUndefined();
  });
  it('own treatments come first, without duplicates', () => {
    expect(ownInfo([{ name: 'Brinsupri (brensocatib)' }, { name: 'Nebulised saline' }, { name: 'Brinsupri' }]).map(i => i.key)).toEqual(['brinsupri', 'saline']);
  });
  it('due list shows due items first, then next upcoming', () => {
    const list = dueList([tr({ name: 'A', next: '2026-12-05' }), tr({ name: 'B', next: '2026-11-27', days: 1 }), tr({ name: 'C', next: '2026-11-20' }), tr({ name: 'D', days: 0 })], '2026-11-27');
    expect(list.map(i => [i.treatment.name, i.due])).toEqual([['C', true], ['B', true], ['A', false]]);
  });
  it('set weekdays schedule only those days (Mon, Wed, Fri)', () => {
    const t = tr({ days: 1, weekdays: [1, 3, 5] });
    expect(scheduledOn(t, '2026-11-30')).toBe(true); // Monday
    expect(scheduledOn(t, '2026-12-01')).toBe(false); // Tuesday
    expect(nextScheduled(t, '2026-12-01')).toBe('2026-12-02');
    expect(scheduleText(t)).toBe('on Monday, Wednesday, Friday');
  });
  it('on and off cycles count the cycle day and skip off days', () => {
    const t = tr({ days: 1, cycle: { on: 28, off: 28, start: '2026-11-01' } });
    expect(cyclePosition(t, '2026-11-01')).toEqual({ phase: 'on', day: 1, length: 28 });
    expect(cyclePosition(t, '2026-11-28')).toEqual({ phase: 'on', day: 28, length: 28 });
    expect(cyclePosition(t, '2026-11-29')).toEqual({ phase: 'off', day: 1, length: 28 });
    expect(cyclePosition(t, '2026-12-27')).toEqual({ phase: 'on', day: 1, length: 28 });
    expect(scheduledOn(t, '2026-12-01')).toBe(false);
    expect(nextScheduled(t, '2026-12-01')).toBe('2026-12-27');
  });
  it('a preset treatment carries its weekdays and starts its cycle on the start date', () => {
    expect(presetTreatment('Azithromycin (long term)', '2026-11-30').weekdays).toEqual([1, 3, 5]);
    expect(presetTreatment('Inhaled antibiotic', '2026-11-30').cycle).toEqual({ on: 28, off: 28, start: '2026-11-30' });
    expect(presetTreatment('Brinsupri (brensocatib)', '2026-11-30').cycle).toBeUndefined();
  });
  it('daily pills in the check in put Brinsupri first', () => {
    const pills = dailyPills([tr({ id: 'a', name: 'Azithromycin (long term)', days: 1 }), tr({ id: 'b', name: 'Brinsupri (brensocatib)', days: 1 }), tr({ id: 'c', name: 'Nebulised saline', kind: 'Nebuliser', days: 1 })]);
    expect(pills.map(p => p.id)).toEqual(['b', 'a']);
  });
  it('doctor report keeps side effect notes with their own treatment and shows cycle day', () => {
    const p = { ...blankProfile(), treatments: [tr({ id: 'a', name: 'Brinsupri' }), tr({ id: 'b', name: 'Inhaled antibiotic', days: 1, cycle: { on: 28, off: 28, start: '2026-11-01' }, notes: [{ id: 'n', date: '2026-11-21', text: 'Tight chest after dose' }] })] };
    const s = treatmentSummaries(p, '2026-08-01', '2026-11-10');
    expect(s.map(x => x.notes.length)).toEqual([0, 1]);
    expect(s[1]?.cycle).toBe('Cycle: on day 10 of 28');
  });
});
