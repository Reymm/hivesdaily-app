import { describe, expect, it } from 'vitest';
import { blankProfile, type Treatment } from '@/lib/aerd-store';
import { PRESETS } from '@/lib/aerd-data';
import { cyclePosition, dueList, infoFor, nextScheduled, ownInfo, presetTreatment, scheduledOn, scheduleText, treatmentSummaries } from '@/lib/aerd-treatments';

const tr = (o: Partial<Treatment>): Treatment => ({ id: o.name ?? 'x', name: 'X', kind: 'Pill', days: 14, next: '2026-11-27', dose: '', reminder: false, time: '09:00', started: '', notes: [], history: [], ...o });

describe('HivesDaily treatment shelf', () => {
  it('presets are the content pack shelf: antihistamines, add ons, injections, Rhapsido, ciclosporin and steroid courses', () => {
    expect(PRESETS.map(p => p.name)).toEqual(['Cetirizine', 'Levocetirizine', 'Loratadine', 'Desloratadine', 'Fexofenadine', 'Bilastine', 'Rupatadine', 'Famotidine (H2 blocker)', 'Montelukast', 'Xolair (omalizumab)', 'Dupixent (dupilumab)', 'Rhapsido (remibrutinib)', 'Ciclosporin (cyclosporine)', 'Steroid course (prednisone or prednisolone)']);
    expect(PRESETS.find(p => p.name.startsWith('Xolair'))).toMatchObject({ days: 28, kind: 'Injection' });
    expect(PRESETS.find(p => p.name.startsWith('Dupixent'))).toMatchObject({ days: 14, kind: 'Injection' });
    expect(PRESETS.find(p => p.name.startsWith('Rhapsido'))).toMatchObject({ days: 1, perDay: 2 });
    expect(PRESETS.find(p => p.name.startsWith('Steroid'))).toMatchObject({ days: 0, kind: 'Course' });
    expect(PRESETS.some(p => /NSAID|aspirin|Stripe/i.test(p.name))).toBe(false);
  });
  it('up to four times the antihistamine dose is presented as normal, never as an error', () => {
    for (const p of PRESETS.filter(p => /tirizine|tadine|fenadine|bilastine/i.test(p.name))) expect(p.note).toMatch(/up to four times the standard dose/);
    expect(infoFor('Cetirizine')?.summary).toMatch(/normal, recommended step, not an overdose/);
    expect(JSON.stringify(PRESETS)).not.toMatch(/too many|exceed|overdose warning/i);
  });
  it('each treatment gets only its own information', () => {
    expect(infoFor('Fexofenadine')?.key).toBe('antihistamine');
    expect(infoFor('Xolair (omalizumab)')?.summary).toMatch(/every 4 weeks/);
    expect(infoFor('Dupixent (dupilumab)')?.summary).toMatch(/every 2 weeks/);
    expect(infoFor('Rhapsido (remibrutinib)')?.summary).toMatch(/twice a day/);
    expect(infoFor('Cyclosporine')?.key).toBe('ciclosporin');
    expect(infoFor('Prednisolone course')?.key).toBe('steroid');
    expect(infoFor('My own pill')).toBeUndefined();
    expect(infoFor('Xolair (omalizumab)')?.summary).not.toMatch(/Dupixent|Rhapsido/);
  });
  it('own treatments come first, without duplicates', () => {
    expect(ownInfo([{ name: 'Xolair (omalizumab)' }, { name: 'Cetirizine' }, { name: 'Xolair' }, { name: 'Bilastine' }]).map(i => i.key)).toEqual(['xolair', 'antihistamine']);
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
  it('a preset treatment carries its interval and times a day, and a steroid course has no schedule', () => {
    expect(presetTreatment('Xolair (omalizumab)', '2026-11-30')).toMatchObject({ days: 28, kind: 'Injection', next: '2026-11-30' });
    expect(presetTreatment('Rhapsido (remibrutinib)', '2026-11-30')).toMatchObject({ days: 1, perDay: 2 });
    expect(presetTreatment('Cetirizine', '2026-11-30').cycle).toBeUndefined();
    expect(scheduleText(presetTreatment('Steroid course (prednisone or prednisolone)'))).toBe('use log only');
    expect(scheduleText(presetTreatment('Xolair (omalizumab)'))).toBe('every 4 weeks');
    expect(scheduleText(presetTreatment('Dupixent (dupilumab)'))).toBe('every 2 weeks');
  });
  it('doctor report keeps side effect notes with their own treatment and shows cycle day', () => {
    const p = { ...blankProfile(), treatments: [tr({ id: 'a', name: 'Xolair (omalizumab)' }), tr({ id: 'b', name: 'Ciclosporin (cyclosporine)', days: 1, cycle: { on: 28, off: 28, start: '2026-11-01' }, notes: [{ id: 'n', date: '2026-11-21', text: 'Headache after dose' }] })] };
    const s = treatmentSummaries(p, '2026-08-01', '2026-11-10');
    expect(s.map(x => x.notes.length)).toEqual([0, 1]);
    expect(s[1]?.cycle).toBe('Cycle: on day 10 of 28');
  });
});
