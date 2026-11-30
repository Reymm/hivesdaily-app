import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { DELETE_FAILED, DELETE_PARTIAL, DELETE_UNAVAILABLE, deleteViaRoute, removeAccountFlow } from '@/lib/aerd-account';
import { BACKUP_OFF_KEY, backupEnabled, turnBackupOff } from '@/lib/aerd-backup';

describe('Delete my account (H1, H2)', () => {
  it('phone apps call the hosted route with the user token and report success', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    expect(await deleteViaRoute('https://example.test/', 'a.b.c', fetcher as unknown as typeof fetch)).toEqual({ ok: true });
    expect(fetcher).toHaveBeenCalledWith('https://example.test/api/public/delete-account', expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ authorization: 'Bearer a.b.c' }) }));
  });
  it('says plainly when no hosted site is set, instead of a fake connection error', async () => {
    const fetcher = vi.fn();
    expect(await deleteViaRoute('', 'a.b.c', fetcher as unknown as typeof fetch)).toEqual({ ok: false, partial: false, message: DELETE_UNAVAILABLE });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('tells a partial delete apart from nothing deleted', async () => {
    const partial = vi.fn(async () => new Response(JSON.stringify({ ok: false, partial: true }), { status: 500 }));
    expect(await deleteViaRoute('https://x.test', 't.o.k', partial as unknown as typeof fetch)).toMatchObject({ ok: false, partial: true, message: DELETE_PARTIAL });
    const offline = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
    expect(await deleteViaRoute('https://x.test', 't.o.k', offline as unknown as typeof fetch)).toMatchObject({ ok: false, partial: false, message: DELETE_FAILED });
  });
  it('a failed delete leaves backup on and changes nothing on the phone', async () => {
    localStorage.clear();
    const onDeleted = vi.fn(async () => { turnBackupOff(localStorage); });
    const r = await removeAccountFlow({ deleteRemote: async () => { throw new Error('offline'); }, onDeleted });
    expect(r.ok).toBe(false);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(backupEnabled(localStorage)).toBe(true);
    expect(localStorage.getItem(BACKUP_OFF_KEY)).toBeNull();
  });
  it('turns backup off and wipes only after the server confirms', async () => {
    localStorage.clear();
    const onDeleted = vi.fn(async () => { turnBackupOff(localStorage); });
    expect(await removeAccountFlow({ deleteRemote: async () => ({ ok: true }), onDeleted })).toEqual({ ok: true });
    expect(onDeleted).toHaveBeenCalledOnce();
    expect(backupEnabled(localStorage)).toBe(false);
  });
  it('Settings no longer records an account_deleted event or turns backup off before the server call', () => {
    const src = readFileSync('src/components/aerd/extras.tsx', 'utf8');
    const fn = src.slice(src.indexOf('async function removeAccount'), src.indexOf('const signedIn'));
    expect(fn).not.toContain("'account_deleted'");
    expect(fn.indexOf('turnBackupOff')).toBeGreaterThan(fn.indexOf('onDeleted'));
  });
  it('the phone route only answers the app webview origins and needs a bearer token', () => {
    const src = readFileSync('src/routes/api/public/delete-account.ts', 'utf8');
    expect(src).toContain("'capacitor://localhost'");
    expect(src).not.toContain("'Access-Control-Allow-Origin': '*'");
    expect(src).toContain('userFromBearer');
  });
});
