import { describe, it, expect, vi, beforeEach } from 'vitest';
import { blankProfile, id, today, type Store } from '@/lib/aerd-store';
import { BACKUP_USER_KEY, CLOUD_AT_KEY, backupError, restoreOffer } from '@/lib/aerd-backup';

// A Supabase stand in: getUser can answer with an error object (offline, deleted user) instead of throwing.
const cloud = vi.hoisted(() => ({
  row: null as null | { data: unknown; updated_at: string }, upserts: 0,
  user: { id: 'user-1', email: 'me@example.com' } as { id: string; email?: string } | null,
  userError: null as null | { message: string; status?: number; code?: string },
  signedOut: 0, anonSignIns: 0, hasSession: true,
}));
vi.mock('@/integrations/supabase/client', () => {
  const query = { select: () => query, maybeSingle: async () => ({ data: cloud.row, error: null }), insert: async () => ({ error: null }),
    upsert: async (row: { data: unknown; updated_at: string }) => { cloud.upserts++; cloud.row = { data: row.data, updated_at: row.updated_at }; return { error: null }; } };
  return { supabase: { from: () => query, auth: {
    getUser: async () => cloud.userError ? { data: { user: null }, error: cloud.userError } : { data: { user: cloud.user }, error: null },
    getSession: async () => ({ data: { session: cloud.hasSession ? { user: cloud.user } : null } }),
    signOut: async () => { cloud.signedOut++; cloud.hasSession = false; return { error: null }; },
    signInAnonymously: async () => { cloud.anonSignIns++; cloud.userError = null; cloud.user = { id: 'user-new' }; cloud.hasSession = true; return { error: null }; },
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } } };
});
import { ensureAutoBackup } from '@/components/aerd/extras';

const withLogs = (): Store => { const p = blankProfile(); return { version: 1, active: p.id, profiles: [{ ...p, flares: [{ id: id(), date: today(), symptoms: [], antibiotic: '', care: [], note: '' }] }] }; };

/* A signed-in account (Matt, 18 Dec 2026: backup is for a signed-in account only; an automatic account no longer uploads). */
beforeEach(() => { localStorage.clear(); localStorage.setItem('hives-last-backup', '2026-12-01T00:00:00.000Z'); cloud.row = null; cloud.upserts = 0; cloud.user = { id: 'user-1', email: 'me@example.com' }; cloud.userError = null; cloud.signedOut = 0; cloud.anonSignIns = 0; cloud.hasSession = true; });

describe('backups never stop silently (H4)', () => {
  it('an offline getUser error is recorded and shown, not treated as no account', async () => {
    cloud.userError = Object.assign(new Error('Failed to fetch'), { status: 0 });
    await expect(ensureAutoBackup(withLogs())).rejects.toBeTruthy();
    expect(backupError(localStorage)?.message).toBe('Failed to fetch');
    expect(cloud.upserts).toBe(0);
  });
  it('a deleted or revoked account is signed out on this device and never swapped for a new automatic account', async () => {
    cloud.userError = { message: 'User from sub claim in JWT does not exist', status: 403, code: 'user_not_found' };
    localStorage.setItem(BACKUP_USER_KEY, 'user-1');
    expect(await ensureAutoBackup(withLogs())).toBe('no-account');
    expect(cloud.signedOut).toBe(1);
    expect(cloud.anonSignIns).toBe(0);
    expect(cloud.upserts).toBe(0);
    expect(localStorage.getItem(BACKUP_USER_KEY)).toBeNull();
  });
  it('no signed-in account: nothing is uploaded, no automatic account is made, and it is never reported as backed up', async () => {
    cloud.user = null;
    expect(await ensureAutoBackup(withLogs())).toBe('no-account');
    cloud.user = { id: 'anon-1' }; // an automatic (anonymous) account from before Dec 12 or from research sharing
    expect(await ensureAutoBackup(withLogs())).toBe('no-account');
    expect(cloud.upserts).toBe(0);
    expect(cloud.anonSignIns).toBe(0);
  });
});

describe('a stale phone never overwrites a newer cloud backup (M16; since the crossover it merges)', () => {
  it('a phone whose copy is older merges the newer cloud copy in: nothing the other device logged is lost', async () => {
    const old = withLogs();
    expect(await ensureAutoBackup(old)).toBe('done');
    // The other device (the website or another phone on this account) logs more, writing a later copy.
    const newer: Store = JSON.parse(JSON.stringify(old));
    newer.profiles[0]!.flares.push({ id: 'from-other-device', date: today(), symptoms: [], antibiotic: '', care: [], note: 'other' });
    cloud.row = { data: newer, updated_at: new Date(Date.parse(localStorage.getItem(CLOUD_AT_KEY)!) + 60_000).toISOString() };
    // The old phone opens: it keeps its own logs and takes the other device's, and the cloud copy keeps them too.
    expect(await ensureAutoBackup(old)).toBe('done');
    const ids = (cloud.row.data as Store).profiles[0]!.flares.map(f => f.id);
    expect(ids).toContain('from-other-device');
    expect(ids).toContain(old.profiles[0]!.flares[0]!.id);
  });
  it('an account copy this version cannot read is held, never written over', async () => {
    expect(await ensureAutoBackup(withLogs())).toBe('done');
    const unreadable = { version: 1, profiles: 'from a newer version' };
    cloud.row = { data: unreadable as never, updated_at: '2099-01-01T00:00:00.000Z' };
    expect(await ensureAutoBackup(withLogs())).toBe('held');
    expect(cloud.row!.data).toBe(unreadable);
    expect(restoreOffer(localStorage)).toMatchObject({ localFresh: false });
  });
  it('an unchanged phone writes nothing new', async () => {
    const s = withLogs();
    expect(await ensureAutoBackup(s)).toBe('done');
    expect(await ensureAutoBackup(s)).toBe('done');
    expect(cloud.upserts).toBe(1);
  });
});
