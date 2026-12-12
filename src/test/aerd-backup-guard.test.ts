import { describe, it, expect, vi, beforeEach } from 'vitest';
import { blankProfile, id, today, type Store } from '@/lib/aerd-store';
import { backupDecision, isFreshStore, forgetLocalBackupState, BACKUP_OFF_KEY, BACKUP_USER_KEY, BACKUP_ERROR_KEY, RESTORE_OFFER_KEY, LAST_BACKUP_KEY, backupError, restoreOffer } from '@/lib/aerd-backup';
import { presetTreatment } from '@/lib/aerd-treatments';

const cloud = vi.hoisted(() => ({ row: null as null | { data: unknown; updated_at: string }, upserts: 0, failUpsert: false }));
vi.mock('@/integrations/supabase/client', () => {
  const query = { select: () => query, maybeSingle: async () => ({ data: cloud.row, error: null }), insert: async () => ({ error: null }),
    upsert: async (row: { data: unknown; updated_at: string }) => { if (cloud.failUpsert) return { error: new Error('network down') }; cloud.upserts++; cloud.row = { data: row.data, updated_at: row.updated_at }; return { error: null }; } };
  return { supabase: { from: () => query, auth: { getUser: async () => ({ data: { user: { id: 'user-1' } } }), getSession: async () => ({ data: { session: { user: { id: 'user-1', email: 'signed-in@example.com' } } } }), signInAnonymously: async () => ({ error: null }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } } };
});
import { ensureAutoBackup } from '@/components/aerd/extras';

const store = (p = blankProfile()): Store => ({ version: 1, active: p.id, profiles: [p] });
const withLogs = () => { const p = blankProfile(); return store({ ...p, flares: [{ id: id(), date: today(), symptoms: [], antibiotic: '', care: [], note: '' }] }); };

beforeEach(() => { localStorage.clear(); cloud.row = null; cloud.upserts = 0; cloud.failUpsert = false; });

describe('backup guard rules', () => {
  it('treats an empty profile or a fresh setup with treatments but no logs as fresh', () => {
    expect(isFreshStore(store())).toBe(true);
    expect(isFreshStore(store({ ...blankProfile(), treatments: [presetTreatment('Nebulised saline')] }))).toBe(true);
    expect(isFreshStore(withLogs())).toBe(false);
  });
  it('never lets a fresh phone push over an existing cloud backup', () => {
    const remote = withLogs();
    expect(backupDecision({ userId: 'u', backedUpTo: null, remote, local: store() })).toBe('offer-restore');
    expect(backupDecision({ userId: 'u', backedUpTo: null, remote, local: withLogs() })).toBe('ask');
    expect(backupDecision({ userId: 'u', backedUpTo: null, remote: null, local: store() })).toBe('push');
    expect(backupDecision({ userId: 'u', backedUpTo: 'u', remote, local: store() })).toBe('push');
    expect(backupDecision({ userId: 'u', backedUpTo: null, remote, local: remote })).toBe('push');
  });
  it('local delete forgets only this phone backup state and keeps the backup switch', () => {
    [BACKUP_USER_KEY, BACKUP_ERROR_KEY, RESTORE_OFFER_KEY, LAST_BACKUP_KEY].forEach(k => localStorage.setItem(k, 'x'));
    localStorage.setItem(BACKUP_OFF_KEY, '1');
    forgetLocalBackupState(localStorage);
    expect([BACKUP_USER_KEY, BACKUP_ERROR_KEY, RESTORE_OFFER_KEY, LAST_BACKUP_KEY].map(k => localStorage.getItem(k))).toEqual([null, null, null, null]);
    expect(localStorage.getItem(BACKUP_OFF_KEY)).toBe('1');
  });
});

describe('automatic backup against the cloud', () => {
  it('new phone: a fresh profile does not overwrite the existing backup and a restore is offered', async () => {
    const saved = withLogs(); cloud.row = { data: saved, updated_at: '2026-11-29T10:00:00Z' };
    expect(await ensureAutoBackup(store())).toBe('held');
    expect(cloud.upserts).toBe(0);
    expect(cloud.row.data).toBe(saved);
    expect(restoreOffer(localStorage)).toMatchObject({ userId: 'user-1', localFresh: true });
  });
  it('after delete everything on this phone, the next setup leaves the cloud backup untouched', async () => {
    const saved = withLogs();
    expect(await ensureAutoBackup(saved)).toBe('done');
    forgetLocalBackupState(localStorage);
    expect(await ensureAutoBackup(store())).toBe('held');
    expect(cloud.row!.data).toEqual(saved);
  });
  it('keeps backing up once this phone owns the backup', async () => {
    expect(await ensureAutoBackup(withLogs())).toBe('done');
    expect(await ensureAutoBackup(store())).toBe('done');
    expect(cloud.upserts).toBe(2);
  });
  it('records a failed backup so Settings can say so, and clears it on success', async () => {
    cloud.failUpsert = true;
    await expect(ensureAutoBackup(withLogs())).rejects.toThrow('network down');
    expect(backupError(localStorage)?.message).toBe('network down');
    cloud.failUpsert = false;
    await ensureAutoBackup(withLogs());
    expect(backupError(localStorage)).toBeNull();
  });
});
