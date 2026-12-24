import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { KeepSafe, finishSignIn, pendingSignInKey, sendEmailDoor, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { emailDoorProblem } from '@/lib/fleet-backup/ui';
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

  it('every language has Continue, "or", Google, Apple and Sign out; an app with no password door never shows a password field', () => {
    for (const col of Object.values(BACKUP_STRINGS)) {
      for (const k of ['sendCode', 'or', 'byGoogle', 'byApple', 'signOut'] as const) expect(col[k]).toBeTruthy();
    }
    render(<KeepSafe app={base()} onDone={() => {}} />);
    expect(document.querySelector('input[type=password]')).toBeNull();
    expect(document.body.textContent).not.toMatch(/forgot|password/i);
  });

  it("the email door asks the backend for its own sign-in email (Lovable's email service), never an app mailer", async () => {
    const f = answer({ ok: true }); globalThis.fetch = f as unknown as typeof fetch;
    const signIn = vi.fn(async () => {});
    render(<KeepSafe app={base({ emailCode: true, signIn })} onDone={() => {}} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Your email' }), { target: { value: 'new@b.c' } });
    fireEvent.click(screen.getByText('Continue'));
    expect(await screen.findByLabelText('The code from the email')).toBeTruthy();
    expect(signIn).toHaveBeenCalledWith('email', 'restore', 'new@b.c');
    expect(f).not.toHaveBeenCalled();
  });

  it('the code box follows the template: a code where the email carries one, the link otherwise', async () => {
    const signIn = vi.fn(async () => {});
    expect(await sendEmailDoor(base({ signIn, emailCode: false }), 'a@b.c', 'signin')).toBe(false);
    expect(await sendEmailDoor(base({ signIn, emailCode: true }), 'a@b.c', 'signin')).toBe(true);
    expect(signIn).toHaveBeenCalledTimes(2);
  });

  it('a backend refusal is said plainly, and the pending sign in is taken back', async () => {
    const signIn = vi.fn(async () => { throw Object.assign(new Error('email rate limit exceeded'), { status: 429, code: 'over_email_send_rate_limit' }); });
    await expect(sendEmailDoor(base({ signIn }), 'a@b.c', 'signin')).rejects.toThrow('rate limit');
    expect(localStorage.getItem(pendingSignInKey('one'))).toBeNull();
    expect(emailDoorProblem({ status: 429, code: 'over_email_send_rate_limit' })).toBe('pwTooMany');
    expect(emailDoorProblem({ code: 'email_address_invalid' })).toBe('pwBadEmail');
    expect(emailDoorProblem({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' })).toBe('errOffline');
    expect(emailDoorProblem(new Error('boom'))).toBe('pwFailed');
  });

  it('after a sign in the welcome is asked for once, and the server decides (Dec 24: only Google or Apple accounts get it)', async () => {
    const f = answer({ ok: true }); globalThis.fetch = f as unknown as typeof fetch;
    localStorage.setItem(pendingSignInKey('one'), '1');
    await finishSignIn(base({ linked: async () => true, token: async () => 'tok' }));
    await new Promise(r => setTimeout(r, 0));
    const asks = f.mock.calls.filter(c => String(c[1]?.body) === JSON.stringify({ action: 'welcome' }));
    expect(asks).toHaveLength(1);
    expect(String(asks[0]![0])).toContain('/api/public/backup-code');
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
    expect(callbackUrl('com.hivesdaily.app')).toBe('com.hivesdaily.app://auth-callback');
    expect(oauthTokensOf('com.hivesdaily.app://auth-callback#access_token=a.b.c&refresh_token=r1&token_type=bearer')).toEqual({ access_token: 'a.b.c', refresh_token: 'r1' });
    expect(oauthTokensOf('com.hivesdaily.app://auth-callback?error=access_denied')).toBeNull();
  });
});
