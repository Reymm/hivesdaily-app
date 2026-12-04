import { describe, expect, it } from 'vitest';
import { claimCode, CODE_EMAIL_DOMAIN, enterCode, isCodeEmail, peekCode, scramble, setCode, type AdminApi } from '@/lib/fleet-backup/server';
import { backupCodeCall } from '@/lib/fleet-backup/client';

const KEY = 'service-role-key-for-tests';
const A = '001-015-046-099-000-127-073', B = '002-003-004-005-006-007-008';
type U = { id: string; email?: string | null; is_anonymous?: boolean; app_metadata: Record<string, unknown> };
function fakeAdmin(n = 3) {
  const users = new Map<string, U>(); const backups = new Map<string, { data: unknown; updated_at: string }>(); const consent = new Map<string, string>();
  for (let i = 1; i <= n; i++) users.set(`u${i}`, { id: `u${i}`, is_anonymous: true, app_metadata: {} });
  const moves: string[] = [];
  const api: AdminApi = {
    async getUser(id) { return users.get(id) ?? null; },
    async listUsers(page, per) { return [...users.values()].slice((page - 1) * per, page * per); },
    async setAppMetadata(id, meta) { const u = users.get(id); if (u) u.app_metadata = meta; },
    async readBackup(id) { return backups.get(id) ?? null; },
    async moveAccount(from, to) { moves.push(`${from}->${to}`); for (const [k, v] of consent) if (v === from) consent.set(k, to); backups.delete(from); users.delete(from); },
    async setEmail(id, email) { const u = users.get(id); if (u) { u.email = email; u.is_anonymous = false; } },
    async signInToken(email) { return `token-for-${email}`; },
  };
  return { api, users, backups, consent, moves };
}

describe('fleet backup code server', () => {
  it('stores only a scrambled copy, never the code', async () => {
    const f = fakeAdmin();
    await setCode(f.api, KEY, 'u1', A);
    const saved = JSON.stringify(f.users.get('u1')!.app_metadata);
    expect(saved).not.toContain(A);
    expect(saved).not.toContain(A.replaceAll('-', ''));
    expect(f.users.get('u1')!.app_metadata['backup_code']).toMatchObject({ v: 1, lookup: expect.stringMatching(/^[0-9a-f]{64}$/), hash: expect.stringMatching(/^[0-9a-f]{64}$/) });
  });
  it('the same code scrambles differently each time (salted), but finds the same account', async () => {
    const a = await scramble(KEY, A), b = await scramble(KEY, A);
    expect(a.hash).not.toBe(b.hash); expect(a.lookup).toBe(b.lookup);
  });
  it('a new phone finds the old account by code and sees its backup, changing nothing', async () => {
    const f = fakeAdmin(); await setCode(f.api, KEY, 'u1', A); f.backups.set('u1', { data: { version: 1 }, updated_at: '2026-12-01T10:00:00Z' });
    const r = await peekCode(f.api, KEY, 'u2', A, 1);
    expect(r).toMatchObject({ ok: true, same: false, backup: { data: { version: 1 } } });
    expect(f.users.has('u1')).toBe(true); expect(f.moves).toEqual([]);
  });
  it('a wrong code finds nothing', async () => {
    const f = fakeAdmin(); await setCode(f.api, KEY, 'u1', A);
    await expect(peekCode(f.api, KEY, 'u2', B, 1)).rejects.toMatchObject({ kind: 'no-match' });
    await expect(peekCode(f.api, KEY, 'u2', 'apple river', 2)).rejects.toMatchObject({ kind: 'bad-code' });
  });
  it('allows five tries an hour per account', async () => {
    const f = fakeAdmin(); await setCode(f.api, KEY, 'u1', A);
    for (let i = 0; i < 5; i++) await expect(peekCode(f.api, KEY, 'u2', B, 1000 + i)).rejects.toMatchObject({ kind: 'no-match' });
    await expect(peekCode(f.api, KEY, 'u2', A, 2000)).rejects.toMatchObject({ kind: 'too-many-tries' });
    await expect(peekCode(f.api, KEY, 'u2', A, 3_700_000)).resolves.toMatchObject({ ok: true });
  });
  it('claim moves the account to the new phone: code, consent records and old account', async () => {
    const f = fakeAdmin(); await setCode(f.api, KEY, 'u1', A); f.consent.set('c1', 'u1'); f.backups.set('u1', { data: {}, updated_at: '' });
    await expect(claimCode(f.api, KEY, 'u2', A, 1)).resolves.toEqual({ ok: true, moved: true });
    expect(f.moves).toEqual(['u1->u2']); expect(f.consent.get('c1')).toBe('u2'); expect(f.users.has('u1')).toBe(false);
    await expect(peekCode(f.api, KEY, 'u3', A, 1)).resolves.toMatchObject({ same: false });
    await expect(peekCode(f.api, KEY, 'u2', A, 2)).resolves.toMatchObject({ same: true });
  });
  it('claiming your own code changes nothing', async () => {
    const f = fakeAdmin(); await setCode(f.api, KEY, 'u1', A);
    await expect(claimCode(f.api, KEY, 'u1', A, 1)).resolves.toEqual({ ok: true, moved: false });
    expect(f.moves).toEqual([]);
  });
  it('finds a code past the first page of accounts', async () => {
    const f = fakeAdmin(2500); await setCode(f.api, KEY, 'u2400', A);
    await expect(peekCode(f.api, KEY, 'u1', A, 1)).resolves.toMatchObject({ ok: true, same: false });
  });
});

describe('fleet backup code client', () => {
  it('posts the action with the user token to the given origin', async () => {
    let seen: [string, RequestInit] | null = null;
    const fake = (async (u: string, i: RequestInit) => { seen = [u, i]; return new Response(JSON.stringify({ ok: true, same: false, backup: null })); }) as unknown as typeof fetch;
    await expect(backupCodeCall('https://hivesdaily.com/', 'tok', 'peek', A, fake)).resolves.toMatchObject({ ok: true });
    expect(seen![0]).toBe('https://hivesdaily.com/api/public/backup-code');
    expect(new Headers(seen![1].headers).get('authorization')).toBe('Bearer tok');
    expect(JSON.parse(String(seen![1].body))).toEqual({ action: 'peek', code: A });
  });
  it('says offline when there is no connection', async () => {
    const fake = (async () => { throw new TypeError('fetch failed'); }) as unknown as typeof fetch;
    await expect(backupCodeCall('', 't', 'set', A, fake)).resolves.toMatchObject({ ok: false, kind: 'offline' });
  });
});

describe('fleet backup code: enter (crossover)', () => {
  it('opens the code\'s account on this device; that account stays, so the other device keeps working', async () => {
    const f = fakeAdmin(); f.consent.set('consent-2', 'u2');
    await setCode(f.api, KEY, 'u1', A);
    const r = await enterCode(f.api, KEY, 'u2', A, 1);
    expect(r).toEqual({ ok: true, same: false, email: `u1@${CODE_EMAIL_DOMAIN}`, token: `token-for-u1@${CODE_EMAIL_DOMAIN}` });
    expect(f.users.has('u1')).toBe(true);
    expect(f.users.has('u2')).toBe(false); // this device's own fresh automatic account is retired
    expect(f.consent.get('consent-2')).toBe('u1');
    expect(isCodeEmail(r.email)).toBe(true);
  });
  it('an account that already has an email keeps it, and a signed-in caller is never removed', async () => {
    const f = fakeAdmin(); f.users.get('u1')!.email = 'a@example.com'; f.users.get('u2')!.email = 'b@example.com'; f.users.get('u2')!.is_anonymous = false;
    await setCode(f.api, KEY, 'u1', A);
    await expect(enterCode(f.api, KEY, 'u2', A, 1)).resolves.toMatchObject({ ok: true, email: 'a@example.com' });
    expect(f.users.has('u2')).toBe(true);
  });
  it('your own code changes nothing; a wrong code is refused and counts as a try', async () => {
    const f = fakeAdmin(); await setCode(f.api, KEY, 'u1', A);
    await expect(enterCode(f.api, KEY, 'u1', A, 1)).resolves.toEqual({ ok: true, same: true });
    await expect(enterCode(f.api, KEY, 'u2', B, 1)).rejects.toMatchObject({ kind: 'no-match' });
    for (let i = 0; i < 5; i++) await enterCode(f.api, KEY, 'u3', B, 2).catch(() => {});
    await expect(enterCode(f.api, KEY, 'u3', A, 3)).rejects.toMatchObject({ kind: 'too-many-tries' });
  });
});
