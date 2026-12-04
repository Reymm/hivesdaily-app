// HivesDaily copy of the shared release-gate test: only the log fixtures follow this app's own log shape.
/**
 * Release gate for the fleet join ("I already have logs on another device").
 * A wrong merge is worse than two piles: these tests prove no log is lost or duplicated, and that
 * the join refuses (changing nothing) whenever it cannot be sure.
 */
import { describe, expect, it } from 'vitest';
import { backupSchema, blankProfile, type Check, type Profile, type Store } from '@/lib/aerd-store';
import { countLogs, joinStores, logIds } from '@/lib/fleet-backup/join';

const OPTS = { perDay: ['checks'], settingsLists: ['treatments'], maxProfiles: 2 } as const;
let n = 0;
const uid = () => `id-${++n}`;
const check = (date: string, v = 3, note = ''): Check => ({ id: uid(), date, values: [v, 2, 2, v, 1, 2, 2, 1], swelling: [], taken: [], pills: {}, triggers: [], note });
const dose = (date: string) => ({ id: uid(), date, site: 'arm', effects: [] as string[] });
const treatment = (name: string) => ({ id: uid(), name, kind: 'shot', days: 14, next: '2026-12-10', dose: '300 mg', reminder: false, time: '09:00', started: '2026-01-01', notes: [] as { id: string; date: string; text: string }[], history: [] as ReturnType<typeof dose>[] });
const person = (name = 'Aoife', year = '1985'): Profile => ({ ...blankProfile(), id: uid(), name, year });
const store = (...profiles: Profile[]): Store => ({ version: 1, active: profiles[0]!.id, profiles });
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const dupes = (ids: string[]) => ids.filter((x, i) => ids.indexOf(x) !== i);

function expectNoLossNoDupes(a: Store, b: Store, out: Store) {
  const ids = logIds(out);
  expect(dupes(ids)).toEqual([]);
  for (const id of logIds(a)) expect(ids).toContain(id);
  for (const id of logIds(b)) expect(ids).toContain(id);
  expect(() => backupSchema.parse(out)).not.toThrow();
}

describe('fleet join: no log lost, none duplicated', () => {
  it('joining a pile with itself changes nothing', () => {
    const p = person(); p.checks = [check('2026-12-01'), check('2026-12-02')];
    const a = store(p);
    const r = joinStores(a, clone(a), OPTS);
    expect(r.ok && r.store).toEqual(a);
    expect(r.ok && r.stats).toEqual({ fromOther: 0, alreadyHere: 2 });
  });

  it('two phones with different days: every check in from both, once each', () => {
    const p = person(); p.checks = [check('2026-12-01')];
    const q = { ...clone(p), checks: [check('2026-12-02'), check('2026-12-03')] };
    const a = store(p), b = store(q);
    const r = joinStores(a, b, OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.profiles[0]!.checks.map(c => c.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(r.stats.fromOther).toBe(2);
    expectNoLossNoDupes(a, b, r.store);
  });

  it('a restored copy that both phones kept adding to: shared logs once, new logs from both', () => {
    const p = person(); p.checks = [check('2026-11-01'), check('2026-11-02')]; p.reactions = [];
    const a = store(p), b = clone(a);
    a.profiles[0]!.checks.push(check('2026-11-03'));
    b.profiles[0]!.checks.push(check('2026-11-04'));
    const r = joinStores(a, b, OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.profiles[0]!.checks.map(c => c.date)).toEqual(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']);
    expect(countLogs(r.store)).toBe(4);
    expectNoLossNoDupes(a, b, r.store);
  });

  it('the same day logged the same way on both phones counts once', () => {
    const p = person(); p.checks = [check('2026-12-01', 4, 'tired')];
    const q = { ...clone(p), checks: [{ ...check('2026-12-01', 4, 'tired') }] };
    const r = joinStores(store(p), store(q), OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.profiles[0]!.checks).toHaveLength(1);
    expect(r.stats).toEqual({ fromOther: 0, alreadyHere: 1 });
  });

  it('the same day logged differently on two phones: refuses, both piles untouched', () => {
    const p = person(); p.checks = [check('2026-12-01', 4)];
    const q = { ...clone(p), checks: [check('2026-12-01', 8)] };
    const a = store(p), b = store(q); const a0 = clone(a), b0 = clone(b);
    const r = joinStores(a, b, OPTS);
    expect(r).toMatchObject({ ok: false, reason: 'conflicts', conflicts: [{ list: 'checks', date: '2026-12-01', reason: 'same-day-different' }] });
    expect(a).toEqual(a0); expect(b).toEqual(b0);
  });

  it('one log edited differently on two phones: refuses rather than pick one', () => {
    const p = person(); const c = check('2026-12-01'); p.checks = [c];
    const q = { ...clone(p), checks: [{ ...c, note: 'edited on the other phone' }] };
    const r = joinStores(store(p), store(q), OPTS);
    expect(r).toMatchObject({ ok: false, reason: 'conflicts', conflicts: [{ id: c.id, reason: 'same-id-different' }] });
  });

  it('a treatment on both phones: doses joined once each, its settings from this phone', () => {
    const p = person(); const t = treatment('Xolair'); const d1 = dose('2026-10-01'); t.history = [d1]; p.treatments = [t];
    const q = clone(p);
    const d2 = dose('2026-10-15'), d3 = dose('2026-10-29');
    p.treatments[0]!.history.push(d2); p.treatments[0]!.next = '2026-10-29';
    q.treatments[0]!.history.push(d3); q.treatments[0]!.next = '2026-11-12'; q.treatments[0]!.dose = '150 mg';
    const r = joinStores(store(p), store(q), OPTS);
    if (!r.ok) throw new Error(r.reason);
    const tt = r.store.profiles[0]!.treatments;
    expect(tt).toHaveLength(1);
    expect(tt[0]!.history.map(d => d.id)).toEqual([d1.id, d2.id, d3.id]);
    expect(tt[0]!.next).toBe('2026-10-29'); expect(tt[0]!.dose).toBe('300 mg');
    expectNoLossNoDupes(store(p), store(q), r.store);
  });

  it('a treatment only on the other phone is added with its doses', () => {
    const p = person(); const q = clone(p); const t = treatment('Dupixent'); t.history = [dose('2026-11-01'), dose('2026-11-15')]; q.treatments = [t];
    const r = joinStores(store(p), store(q), OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.profiles[0]!.treatments[0]!.history).toHaveLength(2);
    expect(r.stats.fromOther).toBe(3);
  });

  it('the same person set up separately on two phones (same name and birth year) becomes one profile', () => {
    const p = person('Aoife', '1985'); p.checks = [check('2026-12-01')];
    const q = person('aoife ', '1985'); q.checks = [check('2026-12-02')];
    const r = joinStores(store(p), store(q), OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.profiles).toHaveLength(1);
    expect(r.store.profiles[0]!.id).toBe(p.id);
    expect(r.store.profiles[0]!.checks).toHaveLength(2);
  });

  it('different people stay separate profiles, never merged', () => {
    const p = person('Aoife', '1985'); p.checks = [check('2026-12-01')];
    const q = person('Ciara', '1990'); q.checks = [check('2026-12-01', 9)];
    const r = joinStores(store(p), store(q), OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.profiles.map(x => x.name)).toEqual(['Aoife', 'Ciara']);
    expect(r.store.active).toBe(p.id);
    expectNoLossNoDupes(store(p), store(q), r.store);
  });

  it('a profile with no name or year is never matched by guess', () => {
    const p = person('', ''); const q = person('', '');
    const r = joinStores(store(p), store(q), OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.profiles).toHaveLength(2);
  });

  it('more people than the app allows: refuses', () => {
    const r = joinStores(store(person('A', '1'), person('B', '2')), store(person('C', '3')), OPTS);
    expect(r).toMatchObject({ ok: false, reason: 'too-many-profiles' });
  });

  it('settings come from this phone, and from the other pile only where this phone has none', () => {
    const p = person(); p.contact = ''; p.specialist = 'Dr Byrne';
    const q = { ...clone(p), contact: 'Mam 0871234567', specialist: 'Dr Other' };
    const r = joinStores(store(p), store(q), OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.profiles[0]!.contact).toBe('Mam 0871234567');
    expect(r.store.profiles[0]!.specialist).toBe('Dr Byrne');
  });

  it('research consent is taken from this phone, never switched on by the other pile', () => {
    const p = person(); const a: Store = { ...store(p), research: { share: false, invite: false, shareFirstOn: '', inviteFirstOn: '' } as Store['research'] };
    const b: Store = { ...clone(a), research: { share: true, invite: true, shareFirstOn: '2026-01-01', inviteFirstOn: '2026-01-01' } as Store['research'] };
    const r = joinStores(a, b, OPTS);
    if (!r.ok) throw new Error(r.reason);
    expect(r.store.research).toEqual(a.research);
  });

  it('randomised: 300 pairs of piles, every log kept once, the result is the same either way round, and joining again changes nothing', () => {
    let seed = 7; const rnd = (k: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % k; };
    for (let round = 0; round < 300; round++) {
      const base = person(); const days = new Set<string>();
      const day = () => { let d; do d = `2026-${String(1 + rnd(12)).padStart(2, '0')}-${String(1 + rnd(28)).padStart(2, '0')}`; while (days.has(d)); days.add(d); return d; };
      for (let i = rnd(6); i > 0; i--) base.checks.push(check(day()));
      const t = treatment('T'); for (let i = rnd(4); i > 0; i--) t.history.push(dose(day())); if (rnd(2)) base.treatments.push(t);
      const a = store(base), b = clone(a);
      for (let i = rnd(5); i > 0; i--) a.profiles[0]!.checks.push(check(day()));
      for (let i = rnd(5); i > 0; i--) b.profiles[0]!.checks.push(check(day()));
      for (let i = rnd(3); i > 0; i--) a.profiles[0]!.reactions.push({ id: uid(), date: day(), type: 't', symptoms: [], cause: '', detail: '', duration: '', help: [], note: '' });
      if (b.profiles[0]!.treatments[0]) for (let i = rnd(3); i > 0; i--) b.profiles[0]!.treatments[0]!.history.push(dose(day()));
      if (rnd(4) === 0) b.profiles.push(person(`P${round}`, '2000'));
      const ab = joinStores(a, b, OPTS), ba = joinStores(b, a, OPTS);
      if (!ab.ok || !ba.ok) throw new Error(`round ${round}: ${!ab.ok ? ab.reason : ''}`);
      expectNoLossNoDupes(a, b, ab.store);
      const union = new Set([...logIds(a), ...logIds(b)]);
      expect(logIds(ab.store)).toHaveLength(union.size);
      expect(new Set(logIds(ba.store))).toEqual(new Set(logIds(ab.store)));
      const again = joinStores(ab.store, b, OPTS);
      expect(again.ok && again.store).toEqual(ab.store);
    }
  });
});
