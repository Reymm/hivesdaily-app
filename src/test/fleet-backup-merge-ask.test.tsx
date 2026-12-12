/**
 * Release gate for "These two profiles are both yours; merge them?" (owner decision via Muse):
 * after a join leaves two unnamed profiles, the app asks; it never merges on its own, and a clash merges nothing.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { backupSchema, blankProfile, type Check, type Store } from '@/lib/aerd-store';
import { formatCode } from '@/lib/fleet-backup/backup-code';
import type { BackupCodeAnswer } from '@/lib/fleet-backup/client';
import { logIds, mergeProfiles, unnamedPair } from '@/lib/fleet-backup/join';
import { MergeProfilesAsk, mergeOfferKey, restoreByCode, type FleetBackupApp } from '@/lib/fleet-backup/ui';

const JOIN = { perDay: ['checks'], settingsLists: ['treatments'] } as const;
const check = (id: string, date: string, v = 3): Check => ({ id, date, values: [v, 2, 2, v, 1, 2, 2, 1], swelling: [], taken: [], pills: {}, triggers: [], note: '' });
const pile = (pid: string, name: string, ...checks: Check[]): Store => ({ version: 1, active: pid, profiles: [{ ...blankProfile(), id: pid, name, checks }] });
const CODE = [1, 15, 46, 99, 0, 127, 73];

function harness(local: Store, remote: Store) {
  const app: FleetBackupApp<Store> = {
    key: 'test', name: 'HivesDaily', lang: 'en', origin: async () => '', token: async () => 'tok', linked: async () => false, loggedDays: 0,
    store: local, parse: d => backupSchema.parse(d), save: s => { app.store = s; }, push: async () => {},
    join: JOIN, signIn: async () => {}, readOwnBackup: async () => null,
    accountId: async () => 'acct', enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  };
  const call = async (_o: string, _t: string, action: string): Promise<BackupCodeAnswer> =>
    action === 'peek' ? { ok: true, same: false, backup: { data: remote, updated_at: '2026-12-01T10:00:00Z' } } : action === 'enter' ? { ok: true, same: false, email: 'x@backup-code.invalid', token: 't' } : { ok: true, moved: true };
  return { app, call };
}

describe('join leaves two unnamed profiles: ask, never guess', () => {
  beforeEach(() => localStorage.clear());

  it('a join of two unnamed profiles records the ask, and keeps both profiles until the person answers', async () => {
    const h = harness(pile('phone', '', check('a', '2026-12-04')), pile('web', '', check('b', '2026-12-01'), check('c', '2026-12-02')));
    const r = await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    expect(r.ok).toBe(true);
    expect(h.app.store!.profiles.map(p => p.id)).toEqual(['phone', 'web']);
    expect(JSON.parse(localStorage.getItem(mergeOfferKey('test'))!)).toEqual({ keep: 'phone', drop: 'web' });
  });

  it('a named profile is never offered', async () => {
    const h = harness(pile('phone', 'Aoife', check('a', '2026-12-04')), pile('web', '', check('b', '2026-12-01')));
    await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    expect(h.app.store!.profiles).toHaveLength(2);
    expect(localStorage.getItem(mergeOfferKey('test'))).toBeNull();
    expect(unnamedPair(h.app.store)).toBeNull();
  });

  it('yes: one profile, every log once, the other profile gone', async () => {
    const h = harness(pile('phone', '', check('a', '2026-12-04')), pile('web', '', check('b', '2026-12-01'), check('c', '2026-12-02')));
    await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    const { rerender } = render(<MergeProfilesAsk app={h.app as FleetBackupApp<unknown>} />);
    expect(await screen.findByText('These two profiles are both yours; merge them?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Yes, merge them/ }));
    await waitFor(() => expect(h.app.store!.profiles).toHaveLength(1));
    rerender(<MergeProfilesAsk app={h.app as FleetBackupApp<unknown>} />);
    expect(h.app.store!.profiles[0]!.id).toBe('phone');
    expect(h.app.store!.active).toBe('phone');
    expect(logIds(h.app.store).sort()).toEqual(['a', 'b', 'c']);
    expect(localStorage.getItem(mergeOfferKey('test'))).toBeNull();
    expect(screen.queryByTestId('merge-profiles')).toBeNull();
  });

  it('keep them separate: nothing changes and the ask goes away', async () => {
    const h = harness(pile('phone', '', check('a', '2026-12-04')), pile('web', '', check('b', '2026-12-01')));
    await restoreByCode(h.app, formatCode(CODE, 'en'), h.call);
    const before = JSON.stringify(h.app.store);
    render(<MergeProfilesAsk app={h.app as FleetBackupApp<unknown>} />);
    fireEvent.click(await screen.findByRole('button', { name: /Keep them separate/ }));
    await waitFor(() => expect(screen.queryByTestId('merge-profiles')).toBeNull());
    expect(JSON.stringify(h.app.store)).toBe(before);
    expect(localStorage.getItem(mergeOfferKey('test'))).toBeNull();
  });

  it('a clash (same day logged differently) merges nothing', () => {
    const s: Store = { version: 1, active: 'p', profiles: [{ ...blankProfile(), id: 'p', name: '', checks: [check('a', '2026-12-01', 1)] }, { ...blankProfile(), id: 'q', name: '', checks: [check('b', '2026-12-01', 5)] }] };
    const r = mergeProfiles(s, 'p', 'q', JOIN);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.conflicts[0]!.date).toBe('2026-12-01');
  });

  it('the same day logged the same way on both is kept once', () => {
    const s: Store = { version: 1, active: 'q', profiles: [{ ...blankProfile(), id: 'p', name: '', checks: [check('a', '2026-12-01')] }, { ...blankProfile(), id: 'q', name: '', checks: [check('b', '2026-12-01'), check('c', '2026-12-02')] }] };
    const r = mergeProfiles(s, 'p', 'q', JOIN);
    expect(r.ok).toBe(true);
    const out = r.ok ? backupSchema.parse(r.store) : null;
    expect(out!.profiles.map(p => p.id)).toEqual(['p']);
    expect(out!.active).toBe('p');
    expect(out!.profiles[0]!.checks.map(c => c.id)).toEqual(['a', 'c']);
  });
});
