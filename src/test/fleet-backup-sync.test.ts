/**
 * Release gate for the crossover: one account used on the website and in the phone app. Every
 * backup merges the account's copy with the device's logs against the last agreed copy, so neither
 * side ever overwrites the other.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { backupSchema, blankProfile, type Check, type Profile, type Store } from '@/lib/aerd-store';
import { mergeForBackup, readBase, syncStores, writeBase } from '@/lib/fleet-backup/sync';
import { logIds } from '@/lib/fleet-backup/join';

let n = 0;
const check = (date: string, v = 3, note = ''): Check => ({ id: `c${++n}`, date, values: [v, 2, 2, v, 1, 2, 2, 1], swelling: [], taken: [], pills: {}, triggers: [], note });
const person = (): Profile => ({ ...blankProfile(), id: 'p1', name: 'Aoife', year: '1985' });
const store = (...checks: Check[]): Store => ({ version: 1, active: 'p1', profiles: [{ ...person(), checks }] });
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const ids = (s: Store) => s.profiles[0]!.checks.map(c => c.id).sort();

/** One account in the cloud, two devices (website and app), each with its own copy and base. */
class Device {
  local: Store; base: Store | null = null;
  constructor(public cloud: { data: Store | null }, start: Store) { this.local = clone(start); }
  sync() { const merged = syncStores(this.base, this.local, this.cloud.data); this.local = clone(merged); this.cloud.data = clone(merged); this.base = clone(merged); }
  edit(f: (s: Store) => void) { f(this.local); }
}

describe('crossover sync: website and app on one account', () => {
  it('a log made on the website appears in the app, and one made in the app appears on the website', () => {
    const cloud = { data: null as Store | null };
    const web = new Device(cloud, store(check('2026-12-01')));
    web.sync();
    const app = new Device(cloud, cloud.data!); app.sync();
    web.edit(s => s.profiles[0]!.checks.push(check('2026-12-02'))); web.sync();
    app.sync();
    expect(ids(app.local)).toEqual(ids(web.local));
    app.edit(s => s.profiles[0]!.checks.push(check('2026-12-03'))); app.sync();
    web.sync();
    expect(ids(web.local)).toHaveLength(3);
    expect(web.local).toEqual(app.local);
  });
  it('both log before either syncs: every log from both is kept, none twice', () => {
    const cloud = { data: store(check('2026-12-01')) };
    const web = new Device(cloud, cloud.data); web.base = clone(cloud.data);
    const app = new Device(cloud, cloud.data); app.base = clone(cloud.data);
    web.edit(s => s.profiles[0]!.checks.push(check('2026-12-02')));
    app.edit(s => s.profiles[0]!.checks.push(check('2026-12-03')));
    web.sync(); app.sync(); web.sync();
    expect(ids(web.local)).toHaveLength(3);
    expect(web.local).toEqual(app.local);
  });
  it('an edit on one side and nothing on the other: the edit wins everywhere', () => {
    const c = check('2026-12-01', 3);
    const cloud = { data: store(c) };
    const web = new Device(cloud, cloud.data); web.base = clone(cloud.data);
    const app = new Device(cloud, cloud.data); app.base = clone(cloud.data);
    app.edit(s => { s.profiles[0]!.checks[0]!.note = 'worse after wine'; });
    app.sync(); web.sync();
    expect(web.local.profiles[0]!.checks[0]!.note).toBe('worse after wine');
  });
  it('a delete on one side removes the log everywhere, unless the other side changed it since', () => {
    const a = check('2026-12-01'), b = check('2026-12-02');
    const cloud = { data: store(a, b) };
    const web = new Device(cloud, cloud.data); web.base = clone(cloud.data);
    const app = new Device(cloud, cloud.data); app.base = clone(cloud.data);
    web.edit(s => { s.profiles[0]!.checks = s.profiles[0]!.checks.filter(x => x.id !== a.id && x.id !== b.id); });
    app.edit(s => { s.profiles[0]!.checks.find(x => x.id === b.id)!.note = 'kept'; });
    web.sync(); app.sync(); web.sync();
    expect(ids(app.local)).toEqual([b.id]);
    expect(web.local).toEqual(app.local);
  });
  it('with no base yet (first time this device meets the account), nothing is removed', () => {
    const here = store(check('2026-12-01')), there = store(check('2026-12-02'));
    expect(ids(syncStores(null, here, there))).toHaveLength(2);
  });
  it('the merged store is still a valid backup', () => {
    const here = store(check('2026-12-01')), there = store(check('2026-12-02'));
    expect(() => backupSchema.parse(syncStores(null, here, there))).not.toThrow();
  });
  it('randomised: two devices logging, editing and deleting in any order end the same, with no log lost or doubled', () => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 200; round++) {
      const cloud = { data: store(check('2026-11-01')) as Store | null };
      const devs = [new Device(cloud, cloud.data!), new Device(cloud, cloud.data!)];
      devs.forEach(d => { d.base = clone(cloud.data); });
      const added = new Set<string>(cloud.data!.profiles[0]!.checks.map(c => c.id)); const removed = new Set<string>();
      for (let step = 0; step < 12; step++) {
        const d = devs[Math.floor(rnd() * 2)]!; const r = rnd();
        if (r < 0.45) { const c = check(`2026-12-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`); d.edit(s => s.profiles[0]!.checks.push(c)); added.add(c.id); }
        else if (r < 0.6) { const list = d.local.profiles[0]!.checks; if (list.length) { const x = list[Math.floor(rnd() * list.length)]!; d.edit(s => { s.profiles[0]!.checks = s.profiles[0]!.checks.filter(y => y.id !== x.id); }); removed.add(x.id); } }
        else if (r < 0.75) { const list = d.local.profiles[0]!.checks; if (list.length) list[Math.floor(rnd() * list.length)]!.note = `n${step}`; }
        else d.sync();
      }
      devs[0]!.sync(); devs[1]!.sync(); devs[0]!.sync();
      expect(devs[0]!.local).toEqual(devs[1]!.local);
      const final = logIds(devs[0]!.local).filter(id => id.startsWith('c'));
      expect(new Set(final).size).toBe(final.length);
      for (const id of added) if (!removed.has(id)) expect(final, `round ${round}`).toContain(id);
    }
  });
});

describe('crossover sync: the base is per app and per account', () => {
  beforeEach(() => localStorage.clear());
  it('a different account never merges against another account\'s base', () => {
    writeBase(localStorage, 'aerd', 'acct-1', store(check('2026-12-01')));
    expect(readBase(localStorage, 'aerd', 'acct-2')).toBeNull();
    expect(readBase<Store>(localStorage, 'aerd', 'acct-1')!.profiles[0]!.checks).toHaveLength(1);
  });
  it('mergeForBackup says when logs came in from the other device', () => {
    const mine = store(check('2026-12-01'));
    const theirs = clone(mine); theirs.profiles[0]!.checks.push(check('2026-12-02'));
    writeBase(localStorage, 'aerd', 'a', mine);
    const r = mergeForBackup(localStorage, 'aerd', 'a', mine, theirs, d => backupSchema.parse(d));
    expect(r.changed).toBe(true); expect(ids(r.store)).toHaveLength(2);
    expect(mergeForBackup(localStorage, 'aerd', 'a', mine, null, d => backupSchema.parse(d))).toEqual({ store: mine, changed: false });
  });
});
