/** Dec 24: HivesDaily's emails through Lovable without moving a user or a log: Supabase's signed hook calls a mail-only Lovable project. */
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sent = vi.fn(async (..._a: unknown[]) => ({}));
vi.mock('@lovable.dev/email-js', () => ({ sendLovableEmail: (...a: unknown[]) => sent(...a) }));
import { HIVES_BACKEND, hivesWelcome, mailsOf, supabaseEmailHook } from '@/lib/hives-mail-relay.server';

const KEY = Buffer.from('0123456789abcdef0123456789abcdef'), SECRET = `v1,whsec_${KEY.toString('base64')}`;
const hook = (body: object, over: { at?: number; key?: Buffer; id?: string } = {}) => {
  const raw = JSON.stringify(body), id = over.id ?? 'msg_1', at = String(over.at ?? Math.floor(Date.now() / 1000));
  const sig = createHmac('sha256', over.key ?? KEY).update(`${id}.${at}.${raw}`).digest('base64');
  return new Request('https://relay.test/api/public/supabase-email-hook', { method: 'POST', body: raw, headers: { 'webhook-id': id, 'webhook-timestamp': at, 'webhook-signature': `v1,${sig}` } });
};
const data = { token: '482913', token_hash: 'hash-a', token_new: '', token_hash_new: '', redirect_to: 'https://hivesdaily.com/?a=1&b=2', email_action_type: 'signup', site_url: 'https://hivesdaily.com' };
const signup = { user: { email: 'a@b.test' }, email_data: data };
const mail = (i = 0) => sent.mock.calls[i]![0] as Record<string, string>;
beforeEach(() => { sent.mockReset(); sent.mockResolvedValue({}); vi.stubEnv('HIVES_EMAIL_HOOK_SECRET', SECRET); vi.stubEnv('LOVABLE_API_KEY', 'test'); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('account emails from the Supabase hook', () => {
  it('a signed sign up sends one branded confirm email with the code and HivesDaily’s own link', async () => {
    const r = await supabaseEmailHook(hook(signup));
    expect([r.status, await r.json()]).toEqual([200, {}]);
    expect(sent).toHaveBeenCalledTimes(1);
    expect(mail()).toMatchObject({ to: 'a@b.test', subject: 'Confirm your HivesDaily email', sender_domain: 'notify.hivesdaily.com', idempotency_key: 'auth-msg_1-0', essential: true });
    expect(mail()['html']).toContain('482913');
    expect(mail()['text']).toContain(`${HIVES_BACKEND}/auth/v1/verify?token=hash-a&type=signup&redirect_to=https%3A%2F%2Fhivesdaily.com%2F%3Fa%3D1%26b%3D2`);
  });
  it('unsigned, wrongly signed, changed or old calls send nothing', async () => {
    const changed = hook(signup), copy = new Request(changed.url, { method: 'POST', headers: changed.headers, body: JSON.stringify({ ...signup, user: { email: 'evil@b.test' } }) });
    for (const r of [new Request('https://relay.test', { method: 'POST', body: JSON.stringify(signup) }), hook(signup, { key: Buffer.from('another-secret-another-secret-xx') }), hook(signup, { at: Math.floor(Date.now() / 1000) - 600 }), copy]) expect((await supabaseEmailHook(r)).status).toBe(401);
    vi.stubEnv('HIVES_EMAIL_HOOK_SECRET', '');
    expect((await supabaseEmailHook(hook(signup))).status).toBe(500);
    expect(sent).not.toHaveBeenCalled();
  });
  it('a change of address emails both, each with its own code and link', () => {
    const body = { user: { email: 'old@b.test', new_email: 'new@b.test' }, email_data: { ...data, email_action_type: 'email_change', token: '111111', token_hash: 'for-new', token_new: '222222', token_hash_new: 'for-old' } };
    const [a, b] = mailsOf(body);
    expect([a!.to, a!.token, new URL(a!.url!).searchParams.get('token')]).toEqual(['old@b.test', '111111', 'for-old']);
    expect([b!.to, b!.token, new URL(b!.url!).searchParams.get('token')]).toEqual(['new@b.test', '222222', 'for-new']);
    const one = mailsOf({ ...body, email_data: { ...body.email_data, token_new: '', token_hash_new: '' } });
    expect(one.map(m => m.to)).toEqual(['new@b.test']);
  });
  it('a failed send is an error Supabase shows, never a false success; a busy mailer asks it to try again', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    sent.mockRejectedValueOnce(new Error('down'));
    expect((await supabaseEmailHook(hook(signup))).status).toBe(500);
    sent.mockRejectedValueOnce(Object.assign(new Error('busy'), { status: 429 }));
    const busy = await supabaseEmailHook(hook(signup));
    expect([busy.status, busy.headers.get('retry-after')]).toEqual([429, '2']);
    expect(JSON.stringify(quiet.mock.calls)).not.toMatch(/a@b\.test|482913|hash-a/);
    quiet.mockRestore();
  });
});

describe('the one welcome', () => {
  const ask = (h: Record<string, string> = { authorization: 'Bearer a.b.c', apikey: 'pub' }) => hivesWelcome(new Request('https://relay.test', { method: 'POST', headers: h, body: '{}' }));
  const backend = (user: Record<string, unknown> | null) => {
    const meta = { ...(user?.['user_metadata'] as object) } as Record<string, unknown>;
    const f = vi.fn(async (u: string, i?: RequestInit) => {
      expect(u).toBe(`${HIVES_BACKEND}/auth/v1/user`);
      if (i?.method === 'PUT') Object.assign(meta, (JSON.parse(String(i.body)) as { data: object }).data);
      return user ? Response.json({ ...user, user_metadata: meta }) : new Response('{}', { status: 401 });
    });
    vi.stubGlobal('fetch', f); return { f, meta };
  };
  const fresh = { id: 'u1', email: 'a@b.test', created_at: new Date().toISOString(), app_metadata: { provider: 'email' } };
  it('sends once for a new account, however it was made, and a second ask sends nothing', async () => {
    const { meta } = backend(fresh);
    expect(await (await ask()).json()).toEqual({ ok: true, sent: true });
    expect(meta['fleet_welcomed']).toBeTruthy();
    expect(await (await ask()).json()).toEqual({ ok: true, sent: false, why: 'done' });
    expect(sent).toHaveBeenCalledTimes(1);
    expect(mail()).toMatchObject({ to: 'a@b.test', subject: 'Welcome to HivesDaily', idempotency_key: 'welcome-u1' });
    expect(mail()['text']).toMatch(/Take care,\s*Matt/);
  });
  it('no token, a refused token or an old account: no email', async () => {
    expect((await ask({})).status).toBe(401);
    backend(null); expect((await ask()).status).toBe(401);
    backend({ ...fresh, created_at: '2026-01-01T00:00:00Z' }); expect(await (await ask()).json()).toMatchObject({ sent: false, why: 'old-account' });
    expect(sent).not.toHaveBeenCalled();
  });
  it('a failed send takes the mark back', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { meta } = backend(fresh); sent.mockRejectedValueOnce(new Error('down'));
    expect(await (await ask()).json()).toEqual({ ok: true, sent: false });
    expect(meta['fleet_welcomed']).toBeNull(); quiet.mockRestore();
  });
});

describe('no split, no other mailer', () => {
  it('the relay holds no HivesDaily data key and touches no table', () => {
    const s = readFileSync('src/lib/hives-mail-relay.server.ts', 'utf8');
    expect(s).not.toMatch(/SERVICE_ROLE|supabaseAdmin|\.from\(['"]|rest\/v1/);
  });
  it('the paste-ready Lovable prompt carries these exact files', async () => {
    const { lovablePrompt } = await import('../../scripts/lovable-email-prompt.mjs');
    expect(readFileSync('docs/lovable-email/LOVABLE-PROMPT.txt', 'utf8')).toBe(lovablePrompt());
  });
});
