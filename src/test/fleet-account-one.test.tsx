import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { KeepSafe, finishSignIn, pendingSignInKey, sendEmailDoor, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { codeMail, sendEmailCode, sendWelcome, throttled, welcomeMail, type EmailDeps } from '@/lib/fleet-backup/email-code';
import { oauthTokensOf } from '@/lib/fleet-backup/client';
import { callbackUrl, providersFor } from '@/lib/fleet-backup/oauth';
import { BACKUP_STRINGS } from '@/lib/fleet-backup/strings';

const base = (over: Partial<FleetBackupApp<unknown>> = {}): FleetBackupApp<unknown> => ({
  key: 'one', name: 'AERDaily', lang: 'en', origin: async () => '', token: async () => null, linked: async () => false, loggedDays: 0,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  providers: [], ...over,
});
const answer = (body: unknown, status = 200) => vi.fn(async (_u: string, _i?: RequestInit) => new Response(JSON.stringify(body), { status }));

describe('one account system (owner decision, Dec 12)', () => {
  beforeEach(() => localStorage.clear());

  it('every language has Sign up, Sign in, Forgot password and Sign out, and never a password field', () => {
    for (const col of Object.values(BACKUP_STRINGS)) for (const k of ['signUp', 'signIn', 'forgot', 'forgotHelp', 'sendCode', 'byGoogle', 'byApple', 'signOut'] as const) expect(col[k]).toBeTruthy();
    render(<KeepSafe app={base()} onDone={() => {}} />);
    fireEvent.click(screen.getByTestId('door-sign-up'));
    expect(document.querySelector('input[type=password]')).toBeNull();
  });

  it("the app's own code email: a code box, even on a backend whose own emails carry a link only", async () => {
    const f = answer({ ok: true, sent: true }); globalThis.fetch = f as unknown as typeof fetch;
    const signIn = vi.fn(async () => {});
    render(<KeepSafe app={base({ emailCode: false, signIn })} onDone={() => {}} />);
    fireEvent.click(screen.getByTestId('door-sign-up'));
    fireEvent.change(screen.getByRole('textbox', { name: 'Your email' }), { target: { value: 'new@b.c' } });
    fireEvent.click(screen.getByText('Email me a code'));
    expect(await screen.findByLabelText('The code from the email')).toBeTruthy();
    expect(signIn).not.toHaveBeenCalled();
    const sent = JSON.parse(String(f.mock.calls[0]![1]!.body));
    expect(sent).toEqual({ action: 'email-code', email: 'new@b.c', mode: 'signup', lang: 'en' });
    expect(f.mock.calls[0]![1]!.headers).not.toHaveProperty('authorization');
  });

  it('Forgot password: there is none; it sends the same code', async () => {
    const f = answer({ ok: true }); globalThis.fetch = f as unknown as typeof fetch;
    const { container } = render(<KeepSafe app={base()} onDone={() => {}} />);
    fireEvent.click(screen.getByTestId('door-forgot'));
    expect(container.textContent).toContain('There is no password to forget.');
    fireEvent.change(screen.getByRole('textbox', { name: 'Your email' }), { target: { value: 'a@b.c' } });
    fireEvent.click(screen.getByText('Email me a code'));
    expect(await screen.findByLabelText('The code from the email')).toBeTruthy();
    expect(JSON.parse(String(f.mock.calls[0]![1]!.body)).mode).toBe('reset');
  });

  it("too many emails: says so, and does not fall back to the backend's own email", async () => {
    globalThis.fetch = answer({ ok: false, kind: 'too-many', message: 'Too many emails in a short time. Wait a minute and try again.' }, 429) as unknown as typeof fetch;
    const signIn = vi.fn(async () => {});
    await expect(sendEmailDoor(base({ signIn }), 'a@b.c', 'signin')).rejects.toThrow('Too many emails');
    expect(signIn).not.toHaveBeenCalled();
    expect(localStorage.getItem(pendingSignInKey('one'))).toBeNull();
  });

  it("no mailer yet: the backend's own sign-in email, so nothing breaks before Resend is set up", async () => {
    globalThis.fetch = answer({ ok: false, kind: 'no-mailer', message: 'no mailer' }, 503) as unknown as typeof fetch;
    const signIn = vi.fn(async () => {});
    expect(await sendEmailDoor(base({ signIn, emailCode: false }), 'a@b.c', 'signin')).toBe(false);
    expect(signIn).toHaveBeenCalledWith('email', 'restore', 'a@b.c');
    expect(await sendEmailDoor(base({ signIn, emailCode: true }), 'a@b.c', 'signin')).toBe(true);
  });

  it('after a sign in the welcome email is asked for, with the account token', async () => {
    const f = answer({ ok: true, sent: true }); globalThis.fetch = f as unknown as typeof fetch;
    localStorage.setItem(pendingSignInKey('one'), '1');
    await finishSignIn(base({ linked: async () => true, token: async () => 'tok' }));
    await waitFor(() => expect(f.mock.calls.some(c => String(c[1]?.body).includes('"welcome"'))).toBe(true));
    const call = f.mock.calls.find(c => String(c[1]?.body).includes('"welcome"'))!;
    expect((call[1]!.headers as Record<string, string>)['authorization']).toBe('Bearer tok');
  });
});

describe('the server side of the code email', () => {
  const deps = (meta: Record<string, unknown> = {}, now = 1_000_000_000_000) => {
    const sent: { subject: string; text: string }[] = []; const metas: Record<string, unknown>[] = [];
    const d: EmailDeps = { otp: async () => ({ code: '482913', userId: 'u1', meta }), setMeta: async (_id, m) => { metas.push(m); }, send: async m => { sent.push(m); }, now: () => now };
    return { d, sent, metas };
  };
  const APP = { name: 'BroncDaily', lang: 'en' as const, community: false };

  it('emails the code, never returns it', async () => {
    const { d, sent } = deps();
    const r = await sendEmailCode(d, APP, ' A@B.co ', true);
    expect(r).toEqual({ ok: true, sent: true });
    expect(JSON.stringify(r)).not.toContain('482913');
    expect(sent[0]!.subject).toBe('482913 is your BroncDaily code');
    expect(sent[0]!.text).toContain('No password needed.');
  });
  it('one email a minute, five an hour, per address', () => {
    const now = 10_000_000;
    expect(throttled([now - 30_000], now).ok).toBe(false);
    expect(throttled([now - 61_000], now).ok).toBe(true);
    expect(throttled([1, 2, 3, 4, 5].map(i => now - i * 600_000 + 1), now).ok).toBe(false);
    expect(throttled('junk', now).next).toEqual([now]);
  });
  it('a bad address or no mailer sends nothing', async () => {
    const { d, sent } = deps();
    expect((await sendEmailCode(d, APP, 'nope', true)).ok).toBe(false);
    expect(await sendEmailCode(d, APP, 'a@b.co', false)).toMatchObject({ ok: false, kind: 'no-mailer' });
    expect(sent).toHaveLength(0);
  });
  it('welcome: once, only for a new account, and in the app language and wording rule', async () => {
    const now = Date.parse('2026-12-12T12:00:00Z');
    const { d, sent } = deps({}, now);
    expect(await sendWelcome(d, APP, { id: 'u1', email: 'a@b.co', created_at: '2026-12-12T11:00:00Z' }, true)).toEqual({ ok: true, sent: true });
    expect(sent[0]!.text).toContain('Built with the ones who live with this daily.');
    expect(await sendWelcome(d, APP, { id: 'u1', email: 'a@b.co', created_at: '2026-12-12T11:00:00Z', app_metadata: { fleet_welcomed: 1 } }, true)).toEqual({ ok: true, sent: false });
    expect(await sendWelcome(d, APP, { id: 'u2', email: 'old@b.co', created_at: '2026-01-01T00:00:00Z' }, true)).toEqual({ ok: true, sent: false });
    expect(sent).toHaveLength(1);
    expect(welcomeMail({ name: 'AERDaily', lang: 'en', community: true }, 'a@b.co').text).toContain('Built by a member of the community.');
    const es = codeMail({ name: 'EREA Daily', lang: 'es', community: false }, 'a@b.co', '123456');
    expect(es.subject).toBe('123456 es tu código de EREA Daily');
    expect(es.text).not.toMatch(/\b(the|your|code)\b/i);
  });
});

describe('Google and Apple, one way everywhere', () => {
  it('iPhone shows Google only together with Apple (App Store rule 4.8)', () => {
    expect(providersFor({ web: ['google'], android: ['google'], ios: ['google'] }, 'ios')).toEqual([]);
    expect(providersFor({ web: [], android: [], ios: ['google', 'apple'] }, 'ios')).toEqual(['google', 'apple']);
    expect(providersFor({ web: ['google'], android: ['google'], ios: [] }, 'android')).toEqual(['google']);
    expect(providersFor({ web: ['google'], android: [], ios: [] }, null)).toEqual([]);
  });
  it('the phone app takes the tokens back from its own address', () => {
    expect(callbackUrl('com.broncdaily.app')).toBe('com.broncdaily.app://auth-callback');
    expect(oauthTokensOf('com.broncdaily.app://auth-callback#access_token=a.b.c&refresh_token=r1&token_type=bearer')).toEqual({ access_token: 'a.b.c', refresh_token: 'r1' });
    expect(oauthTokensOf('com.broncdaily.app://auth-callback?error=access_denied')).toBeNull();
  });
});
