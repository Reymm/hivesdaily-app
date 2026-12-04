// HivesDaily copy of the shared release-gate test: only the log fixtures follow this app's own log shape.
import { beforeEach, describe, expect, it } from 'vitest';
import { backupSchema, blankProfile, type Check, type Store } from '@/lib/aerd-store';
import { formatCode, storedCode } from '@/lib/fleet-backup/backup-code';
import type { BackupCodeAnswer } from '@/lib/fleet-backup/client';
import { restoreByCode, type FleetBackupApp } from '@/lib/fleet-backup/ui';

const CODE = [1, 15, 46, 99, 0, 127, 73];
const check = (id: string, date: string, v = 3): Check => ({ id, date, values: [v, 2, 2, v, 1, 2, 2, 1], swelling: [], taken: [], pills: {}, triggers: [], note: '' });
function pile(...checks: Check[]): Store { const p = { ...blankProfile(), id: 'p1', name: 'Aoife', year: '1985', checks }; return { version: 1, active: 'p1', profiles: [p] }; }

function harness(local: Store | null, remote: Store | null, answers: Partial<Record<'peek' | 'claim', BackupCodeAnswer>> = {}) {
  const log: string[] = []; let saved: Store | null = null; let pushed: Store | null = null;
  const app: FleetBackupApp<Store> = {
    key: 'test', name: 'AERDaily', lang: 'en', origin: async () => '', token: async () => 'tok', linked: async () => false, loggedDays: 0,
    store: local, parse: d => backupSchema.parse(d), save: s => { log.push('save'); saved = s; }, push: async s => { log.push('push'); pushed = s; },
    join: { perDay: ['checks'], settingsLists: ['treatments'] }, signIn: async () => {}, readOwnBackup: async () => null,
  };
  const call = async (_o: string, _t: string, action: string): Promise<BackupCodeAnswer> => {
    log.push(action);
    if (action === 'peek') return answers.peek ?? { ok: true, same: false, backup: remote ? { data: remote, updated_at: '2026-12-01T10:00:00Z' } : null };
    return answers.claim ?? { ok: true, moved: true };
  };
  return { app, call, log, saved: () => saved, pushed: () => pushed };
}

describe('fleet restore and join flows (release gate)', () => {
  beforeEach(() => localStorage.clear());
  it('restore on a new phone: logs come back, backed up, then the old account moves here', async () => {
    const h = harness(null, pile(check('a', '2026-12-01'), check('b', '2026-12-02')));
    const r = await restoreByCode(h.app, formatCode(CODE, 'fr'), h.call);
    expect(r).toEqual({ ok: true, mode: 'restored', added: 0, same: 0 });
    expect(h.log).toEqual(['peek', 'save', 'push', 'claim']);
    expect(h.saved()!.profiles[0]!.checks.map(c => c.id)).toEqual(['a', 'b']);
    expect(storedCode(localStorage, 'test')).toEqual(CODE);
  });
  it('join on a phone with logs: both piles in one, each log once, before the old account moves', async () => {
    const h = harness(pile(check('a', '2026-12-01'), check('c', '2026-12-03')), pile(check('a', '2026-12-01'), check('b', '2026-12-02')));
    const r = await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    expect(r).toEqual({ ok: true, mode: 'joined', added: 1, same: 1 });
    expect(h.pushed()!.profiles[0]!.checks.map(c => c.id).sort()).toEqual(['a', 'b', 'c']);
    expect(h.log).toEqual(['peek', 'save', 'push', 'claim']);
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
  it('if the move fails after the backup, the logs are already safe here and the move is retried later', async () => {
    const h = harness(null, pile(check('a', '2026-12-01')), { claim: { ok: false, kind: 'offline', message: '' } });
    const r = await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    expect(r.ok).toBe(true);
    expect(h.log).toEqual(['peek', 'save', 'push', 'claim']);
    expect(localStorage.getItem('test-backup-code-set')).toBe('');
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
