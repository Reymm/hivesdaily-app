import { beforeEach, describe, expect, it } from 'vitest';
import { backupSchema, blankProfile, type Check, type Store } from '@/lib/aerd-store';
import { formatCode, storedCode } from '@/lib/fleet-backup/backup-code';
import type { BackupCodeAnswer } from '@/lib/fleet-backup/client';
import { restoreByCode, type FleetBackupApp } from '@/lib/fleet-backup/ui';

const CODE = [1, 15, 46, 99, 0, 127, 73];
const check = (id: string, date: string, v = 3): Check => ({ id, date, values: [v, 2, 2, v, 1, 2, 2, 1], swelling: [], taken: [], pills: {}, triggers: [], note: '' });
function pile(...checks: Check[]): Store { const p = { ...blankProfile(), id: 'p1', name: 'Aoife', year: '1985', checks }; return { version: 1, active: 'p1', profiles: [p] }; }

function harness(local: Store | null, remote: Store | null, answers: Partial<Record<'peek' | 'claim' | 'enter', BackupCodeAnswer>> = {}) {
  const log: string[] = []; let saved: Store | null = null; let pushed: Store | null = null;
  const app: FleetBackupApp<Store> = {
    key: 'test', name: 'HivesDaily', lang: 'en', origin: async () => '', token: async () => 'tok', linked: async () => false, loggedDays: 0,
    store: local, parse: d => backupSchema.parse(d), save: s => { log.push('save'); saved = s; }, push: async s => { log.push('push'); pushed = s; },
    join: { perDay: ['checks'], settingsLists: ['treatments'] }, signIn: async () => {}, readOwnBackup: async () => null,
    accountId: async () => 'acct', enterAccount: async (tok: string) => { log.push(`enter-session:${tok}`); }, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  };
  const call = async (_o: string, _t: string, action: string): Promise<BackupCodeAnswer> => {
    log.push(action);
    if (action === 'peek') return answers.peek ?? { ok: true, same: false, backup: remote ? { data: remote, updated_at: '2026-12-01T10:00:00Z' } : null };
    if (action === 'enter') return answers.enter ?? { ok: true, same: false, email: 'x@backup-code.invalid', token: 'tok-1' };
    return answers.claim ?? { ok: true, moved: true };
  };
  return { app, call, log, saved: () => saved, pushed: () => pushed };
}

describe('fleet restore and join flows (release gate)', () => {
  beforeEach(() => localStorage.clear());
  it('restore on a new device: logs come back, the code\'s account opens here, then they are backed up into it', async () => {
    const h = harness(null, pile(check('a', '2026-12-01'), check('b', '2026-12-02')));
    const r = await restoreByCode(h.app, formatCode(CODE, 'fr'), h.call);
    expect(r).toEqual({ ok: true, mode: 'restored', added: 0, same: 0 });
    expect(h.log).toEqual(['peek', 'save', 'enter', 'enter-session:tok-1', 'push']);
    expect(h.saved()!.profiles[0]!.checks.map(c => c.id)).toEqual(['a', 'b']);
    expect(storedCode(localStorage, 'test')).toEqual(CODE);
  });
  it('join on a device with logs: both piles in one, each log once, kept here before the account opens', async () => {
    const h = harness(pile(check('a', '2026-12-01'), check('c', '2026-12-03')), pile(check('a', '2026-12-01'), check('b', '2026-12-02')));
    const r = await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    expect(r).toEqual({ ok: true, mode: 'joined', added: 1, same: 1 });
    expect(h.pushed()!.profiles[0]!.checks.map(c => c.id).sort()).toEqual(['a', 'b', 'c']);
    expect(h.log).toEqual(['peek', 'save', 'enter', 'enter-session:tok-1', 'push']);
  });
  it('a join that cannot be sure changes nothing: no save, no backup, no account move', async () => {
    const h = harness(pile(check('a', '2026-12-01', 2)), pile(check('z', '2026-12-01', 9)));
    const r = await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    expect(r).toEqual({ ok: false, message: 'Some days were logged differently on each device, so nothing was joined and both sets of logs are safe. Days: 2026-12-01.' });
    expect(h.log).toEqual(['peek']);
  });
  it('a wrong code changes nothing and says so in the screen language', async () => {
    const h = harness(pile(), null, { peek: { ok: false, kind: 'no-match', message: 'x' } });
    h.app.lang = 'es';
    const r = await restoreByCode(h.app, formatCode(CODE, 'es'), h.call);
    expect(r).toEqual({ ok: false, message: 'Ese código no coincide con ninguna cuenta. Revisa las 7 palabras e inténtalo de nuevo.' });
    expect(h.log).toEqual(['peek']);
  });
  it('typing that is not a code never reaches the server', async () => {
    const h = harness(pile(), pile());
    expect((await restoreByCode(h.app, 'apple river', h.call)).ok).toBe(false);
    expect(h.log).toEqual([]);
  });
  it('if the account cannot be opened (offline), the logs are already kept on this device and it says so', async () => {
    const h = harness(null, pile(check('a', '2026-12-01')), { enter: { ok: false, kind: 'offline', message: '' } });
    const r = await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    expect(r.ok).toBe(false);
    expect(h.log).toEqual(['peek', 'save', 'enter']);
    expect(h.saved()!.profiles[0]!.checks.map(c => c.id)).toEqual(['a']);
  });
  it('entering your own code opens nothing new', async () => {
    const h = harness(null, pile(check('a', '2026-12-01')), { enter: { ok: true, same: true } });
    await expect(restoreByCode(h.app, formatCode(CODE, 'en'), h.call)).resolves.toMatchObject({ ok: true });
    expect(h.log).toEqual(['peek', 'save', 'enter', 'push']);
  });
});

import { finishSignIn, pendingSignInKey } from '@/lib/fleet-backup/ui';
import { storeCode } from '@/lib/fleet-backup/backup-code';
describe('fleet sign in join (email, Apple, Google)', () => {
  beforeEach(() => localStorage.clear());
  function signedIn(local: Store | null, own: Store | null) {
    const h = harness(local, null); h.app.linked = async () => true; h.app.readOwnBackup = async () => own; return h;
  }
  it('does nothing unless a sign in was started on this phone', async () => {
    const h = signedIn(pile(check('a', '2026-12-01')), pile());
    await expect(finishSignIn(h.app, h.call)).resolves.toBeNull();
    expect(h.log).toEqual([]);
  });
  it('joins this phone into the signed-in account, backs up, then moves the old automatic account and its code', async () => {
    const h = signedIn(pile(check('a', '2026-12-01')), pile(check('b', '2026-12-02')));
    localStorage.setItem(pendingSignInKey('test'), '1'); storeCode(localStorage, 'test', CODE);
    await expect(finishSignIn(h.app, h.call)).resolves.toEqual({ ok: true, mode: 'joined', added: 1, same: 0 });
    expect(h.log).toEqual(['save', 'push', 'claim', 'set']);
    expect(h.pushed()!.profiles[0]!.checks.map(c => c.id)).toEqual(['a', 'b']);
    expect(localStorage.getItem(pendingSignInKey('test'))).toBeNull();
  });
  it('a sign in on a new phone restores the account logs', async () => {
    const h = signedIn(null, pile(check('b', '2026-12-02')));
    localStorage.setItem(pendingSignInKey('test'), '1');
    await expect(finishSignIn(h.app, h.call)).resolves.toMatchObject({ ok: true, mode: 'restored' });
    expect(h.saved()!.profiles[0]!.checks.map(c => c.id)).toEqual(['b']);
  });
  it('a sign in join that cannot be sure changes nothing', async () => {
    const h = signedIn(pile(check('a', '2026-12-01', 1)), pile(check('z', '2026-12-01', 9)));
    localStorage.setItem(pendingSignInKey('test'), '1');
    await expect(finishSignIn(h.app, h.call)).resolves.toMatchObject({ ok: false });
    expect(h.log).toEqual([]);
  });
});

import { accountKey, followAccount } from '@/lib/fleet-backup/ui';
describe('a device follows its account when another device folds it into a sign in', () => {
  beforeEach(() => localStorage.clear());
  it('was on account A by code, now finds itself on a new empty account: enters the code again and backs up there', async () => {
    const h = harness(pile(check('a', '2026-12-01')), null);
    storeCode(localStorage, 'test', CODE); localStorage.setItem(accountKey('test'), 'acct-old');
    await expect(followAccount(h.app, h.call)).resolves.toBe(true);
    expect(h.log).toEqual(['enter', 'enter-session:tok-1', 'push']);
  });
  it('does nothing on the account it already knows, without a code, or when signed in on purpose', async () => {
    const h = harness(pile(), null);
    localStorage.setItem(accountKey('test'), 'acct'); storeCode(localStorage, 'test', CODE);
    await expect(followAccount(h.app, h.call)).resolves.toBe(false);
    localStorage.setItem(accountKey('test'), 'other'); localStorage.removeItem('test-backup-code');
    await expect(followAccount(h.app, h.call)).resolves.toBe(false);
    localStorage.setItem(accountKey('test'), 'other'); storeCode(localStorage, 'test', CODE); h.app.linked = async () => true;
    await expect(followAccount(h.app, h.call)).resolves.toBe(false);
    expect(h.log).toEqual([]);
  });
});

describe('restore on a device that has just been set up', () => {
  beforeEach(() => localStorage.clear());
  it('a fresh setup with no logs yet restores the account\'s logs as they are (no join, no extra profile)', async () => {
    const fresh: Store = { version: 1, active: 'p9', profiles: [{ ...blankProfile(), id: 'p9' }] };
    const h = harness(fresh, pile(check('a', '2026-12-01'), check('b', '2026-12-02')));
    await expect(restoreByCode(h.app, formatCode(CODE, 'en'), h.call)).resolves.toMatchObject({ ok: true, mode: 'restored' });
    expect(h.saved()!.profiles.map(p => p.id)).toEqual(['p1']);
    expect(h.saved()!.profiles[0]!.checks.map(c => c.id)).toEqual(['a', 'b']);
  });
});

import { startSignIn } from '@/lib/fleet-backup/ui';
describe('Apple, Google and email restore sign in without manual identity linking', () => {
  beforeEach(() => localStorage.clear());
  function signInHarness(linked: boolean) {
    const calls: string[] = []; let isLinked = linked;
    const app = {
      key: 'test', name: 'HivesDaily', lang: 'en', origin: async () => '', token: async () => 'tok', linked: async () => isLinked, loggedDays: 0,
      store: pile(check('a', '2026-12-01')), parse: (d: unknown) => backupSchema.parse(d), save: () => {}, push: async () => {},
      join: { perDay: ['checks'], settingsLists: ['treatments'] }, readOwnBackup: async () => null,
      signIn: async (how: string) => { calls.push(`signIn:${how}`); isLinked = true; }, accountId: async () => 'acct', enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
    } as unknown as FleetBackupApp<unknown>;
    const fetchCalls: string[] = [];
    globalThis.fetch = (async (_u: string, init: RequestInit) => { fetchCalls.push(JSON.parse(String(init.body)).action); return new Response(JSON.stringify({ ok: true, moved: true }), { status: 200 }); }) as typeof fetch;
    return { app, calls, fetchCalls };
  }
  it('an automatic account gets a code before Apple, so the sign in can fold it in afterwards', async () => {
    const h = signInHarness(false);
    await startSignIn(h.app, 'apple', 'link');
    expect(h.fetchCalls).toEqual(['set']);
    expect(h.calls).toEqual(['signIn:apple']);
    expect(storedCode(localStorage, 'test')).not.toBeNull();
    expect(localStorage.getItem(pendingSignInKey('test'))).toBe('1');
    const calls: string[] = [];
    const r = await finishSignIn(h.app, async (_o, _t, action) => { calls.push(action); return { ok: true, moved: true } as BackupCodeAnswer; });
    expect(r?.ok).toBe(true);
    expect(calls).toEqual(['claim', 'set']);
  });
  it('an account already linked makes no code (its sign in is not folded away)', async () => {
    const h = signInHarness(true);
    await startSignIn(h.app, 'google', 'restore');
    expect(h.fetchCalls).toEqual([]);
    expect(storedCode(localStorage, 'test')).toBeNull();
  });
  it('linking an email keeps the same account: no code is made', async () => {
    const h = signInHarness(false);
    await startSignIn(h.app, 'email', 'link', 'a@b.test');
    expect(h.fetchCalls).toEqual([]);
  });
});
