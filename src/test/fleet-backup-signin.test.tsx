import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { FinishSignIn, HomeSafety, OneAskAtATime, SIGNED_IN_EVENT, accountKey, pendingSignInKey, sendEmailSignIn, type FleetBackupApp } from '@/lib/fleet-backup/ui';

const base = (over: Partial<FleetBackupApp<unknown>> = {}): FleetBackupApp<unknown> => ({
  key: 's', name: 'AERDaily', lang: 'en', origin: async () => '', token: async () => null, linked: async () => false, loggedDays: 1,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  providers: [], ...over,
});

describe('email is a real sign in, never an email change (live test, 12 Dec)', () => {
  beforeEach(() => localStorage.clear());
  it('every email goes out as a sign in, and this device\'s logs are set to join the account', async () => {
    const signIn = vi.fn(async () => {});
    expect(await sendEmailSignIn(base({ signIn }), 'a@b.c')).toBe('restore');
    expect(signIn.mock.calls).toEqual([['email', 'restore', 'a@b.c']]);
    expect(localStorage.getItem(pendingSignInKey('s'))).toBe('1');
  });
  it('a failure sends nothing more and leaves nothing pending', async () => {
    const signIn = vi.fn(async () => { throw new Error('Failed to fetch'); });
    await expect(sendEmailSignIn(base({ signIn }), 'a@b.c')).rejects.toThrow();
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(pendingSignInKey('s'))).toBeNull();
  });
  it('no adapter adds an email to the automatic account any more (that sent "Confirm your email change")', () => {
    const src = readFileSync('src/components/aerd/fleet-backup-app.tsx', 'utf8');
    expect(src).not.toMatch(/attachEmail|updateUser\(\{ email|email_change/);
    expect(src).toContain('shouldCreateUser: true');
    expect(src).not.toContain('shouldCreateUser: false');
    expect(src).toContain('backupOnForSignIn();');
  });
  it('the words match a sign in by email: one Continue, no sign up / sign in choice, no password', async () => {
    const { container } = render(<HomeSafety app={base()} />);
    fireEvent.click(await screen.findByText('Sign in'));
    await screen.findByTestId('safety-ask');
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Continue', 'Not now']);
    expect(container.textContent).not.toMatch(/Sign up|Forgot|password/i);
  });
  it('second device, end to end on Home: email, then the code, the account\'s logs come in, Home stops asking', async () => {
    let signedIn = false;
    const saved: unknown[] = [], pushed: unknown[] = [];
    const theirs = { profiles: [{ id: 'p1', checks: [{ date: '2026-12-01' }] }] };
    const verifyEmailCode = vi.fn(async () => { signedIn = true; });
    const app = base({ emailCode: true, linked: async () => signedIn, verifyEmailCode, readOwnBackup: async () => theirs, save: s => { saved.push(s); }, push: async s => { pushed.push(s); } });
    const heard = vi.fn(); window.addEventListener(SIGNED_IN_EVENT, heard);
    globalThis.fetch = vi.fn(async () => new Response('{"ok":false,"kind":"no-mailer","message":"x"}', { status: 503 })) as unknown as typeof fetch;
    render(<HomeSafety app={app} />);
    fireEvent.click(await screen.findByText('Sign in'));
    fireEvent.change(await screen.findByRole('textbox', { name: 'Your email' }), { target: { value: 'a@b.c' } });
    fireEvent.click(screen.getByText('Continue'));
    expect(await screen.findByText('We sent a code to a@b.c. Type it here. You can also tap the link in the email.')).toBeTruthy();
    fireEvent.change(await screen.findByLabelText('The code from the email'), { target: { value: '123456' } });
    fireEvent.click(screen.getByText('Sign in with the code'));
    await waitFor(() => expect(verifyEmailCode).toHaveBeenCalledWith('a@b.c', '123456', 'restore'));
    await waitFor(() => expect(saved).toEqual([theirs]));
    expect(pushed).toEqual([theirs]);
    await waitFor(() => expect(heard).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId('safety-ask')).toBeNull());
    window.removeEventListener(SIGNED_IN_EVENT, heard);
  });
  it('the link opened in another tab or browser: a device now on a different signed-in account joins it', async () => {
    localStorage.setItem(accountKey('s'), 'anon-1');
    const theirs = { profiles: [{ id: 'p1', checks: [{ date: '2026-12-01' }] }] };
    const saved: unknown[] = [];
    render(<FinishSignIn app={base({ linked: async () => true, accountId: async () => 'real-1', readOwnBackup: async () => theirs, save: s => { saved.push(s); } })} />);
    await waitFor(() => expect(saved).toEqual([theirs]));
    expect(localStorage.getItem(accountKey('s'))).toBe('real-1');
  });
  it('a device already on its signed-in account does nothing on open', async () => {
    localStorage.setItem(accountKey('s'), 'real-1');
    const read = vi.fn(async () => null);
    render(<FinishSignIn app={base({ linked: async () => true, accountId: async () => 'real-1', readOwnBackup: read })} />);
    await new Promise(r => setTimeout(r, 30));
    expect(read).not.toHaveBeenCalled();
  });
  it('one ask at a time: the research card waits while the account screen is open on Home, and returns with the small strip', async () => {
    render(<><HomeSafety app={base()} /><OneAskAtATime><p>research ask</p></OneAskAtATime></>);
    fireEvent.click(await screen.findByText('Sign in'));
    await screen.findByTestId('safety-ask');
    expect(screen.queryByText('research ask')).toBeNull();
    fireEvent.click(screen.getByText('Not now'));
    expect(await screen.findByText('research ask')).toBeTruthy();
  });
  it('no ask says logs back up automatically before a sign in', async () => {
    const { container } = render(<HomeSafety app={base({ backupOn: false })} />);
    await screen.findByTestId('safety-reminder');
    expect(container.textContent).toContain('Your logs are only on this device.');
    expect(container.textContent).not.toMatch(/back(ed)? up automatically/i);
  });
});
