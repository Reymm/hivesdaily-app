import { describe, it, expect } from 'vitest';
import { parseBackup } from '@/lib/aerd-store';

describe('HivesDaily trackers', () => {
  it('imports an older backup without the newer logs', () => {
    const old = { version: 1, active: 'p1', profiles: [{ id: 'p1', name: 'M', year: '', contact: '', specialist: '', triggers: [], treatments: [{ id: 't', name: 'Brinsupri (brensocatib)', kind: 'Pill', days: 1, next: '2026-11-30', dose: '', reminder: true, history: [] }], checks: [] }] };
    const s = parseBackup(JSON.stringify(old));
    expect(s.profiles[0]?.flares).toEqual([]);
    expect(s.profiles[0]?.reactions).toEqual([]);
    expect(s.profiles[0]?.controls).toEqual([]);
    expect(s.profiles[0]?.epinephrine).toBe(false);
    expect(s.profiles[0]?.allergies).toBe('');
    expect(s.profiles[0]?.clearance).toMatchObject({ timesPerDay: 2, reminder: false });
    expect(s.profiles[0]?.treatments[0]?.time).toBe('09:00');
    expect(s.profiles[0]?.treatments[0]?.notes).toEqual([]);
  });
  it('drops AERD only records from the profile shape', () => {
    const s = parseBackup(JSON.stringify({ version: 1, active: 'p1', profiles: [{ id: 'p1', name: '', year: '', contact: '', specialist: '', triggers: [], treatments: [], checks: [], alcohol: [{}], surgeries: [{}], shotReactions: [{}] }] }));
    const p = s.profiles[0] as Record<string, unknown>;
    for (const k of ['alcohol', 'surgeries', 'shotReactions', 'peaks', 'bursts', 'site']) expect(p[k]).toBeUndefined();
  });
});
