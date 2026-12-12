import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HomeSafety, SIGNED_IN_EVENT, emailTaken, pendingSignInKey, sendEmailSignIn, type FleetBackupApp } from '@/lib/fleet-backup/ui';

const base = (over: Partial<FleetBackupApp<unknown>> = {}): FleetBackupApp<unknown> => ({
  key: 's', name: 'AERDaily', lang: 'en', origin: async () => '', token: async () => null, linked: async () => false, loggedDays: 1,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {},
  providers: [], ...over,
});
const taken = Object.assign(new Error('A user with this email address has already been registered'), { code: 'email_exists', status: 422 });

describe('one email front door: new email links, known email signs in and joins', () => {
  beforeEach(() => localStorage.clear());
  it('knows the "email already has an account" answer, and nothing else', () => {
    expect(emailTaken(taken)).toBe(true);
    expect(emailTaken({ message: 'User already registered' })).toBe(true);
    expect(emailTaken(new Error('Failed to fetch'))).toBe(false);
    expect(emailTaken({ code: 'over_email_send_rate_limit' })).toBe(false);
  });
  it('a new email is added to this device\'s account; nothing moves', async () => {
    const signIn = vi.fn(async () => {});
    expect(await sendEmailSignIn(base({ signIn }), 'a@b.c')).toBe('link');
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledWith('email', 'link', 'a@b.c');
    expect(localStorage.getItem(pendingSignInKey('s'))).toBeNull();
  });
  it('an email that signed in on another device signs in to that account, and this device\'s logs will join it', async () => {
    const signIn = vi.fn(async (_h: string, purpose: string) => { if (purpose === 'link') throw taken; });
    expect(await sendEmailSignIn(base({ signIn }), 'a@b.c')).toBe('restore');
    expect(signIn.mock.calls.map(c => c[1])).toEqual(['link', 'restore']);
    expect(localStorage.getItem(pendingSignInKey('s'))).toBe('1');
  });
  it('any other failure stops: no second email, nothing pending', async () => {
    const signIn = vi.fn(async () => { throw new Error('Failed to fetch'); });
    await expect(sendEmailSignIn(base({ signIn }), 'a@b.c')).rejects.toThrow();
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(pendingSignInKey('s'))).toBeNull();
  });
  it('second device, end to end on Home: email, code from the email, the account\'s logs come in, Home stops asking', async () => {
    let signedIn = false;
    const saved: unknown[] = [], pushed: unknown[] = [];
    const theirs = { profiles: [{ id: 'p1', checks: [{ date: '2026-12-01' }] }] };
    const verifyEmailCode = vi.fn(async () => { signedIn = true; });
    const app = base({
      signIn: async (_h, purpose) => { if (purpose === 'link') throw taken; },
      linked: async () => signedIn, verifyEmailCode, readOwnBackup: async () => theirs,
      save: s => { saved.push(s); }, push: async s => { pushed.push(s); },
    });
    const heard = vi.fn(); window.addEventListener(SIGNED_IN_EVENT, heard);
    render(<HomeSafety app={app} />);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Your email' }), { target: { value: 'a@b.c' } });
    fireEvent.click(screen.getByText('Sign in with email'));
    fireEvent.change(await screen.findByLabelText('Or type the code from the email'), { target: { value: '123456' } });
    fireEvent.click(screen.getByText('Sign in with the code'));
    await waitFor(() => expect(verifyEmailCode).toHaveBeenCalledWith('a@b.c', '123456', 'restore'));
    await waitFor(() => expect(saved).toEqual([theirs]));
    expect(pushed).toEqual([theirs]);
    await waitFor(() => expect(heard).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId('safety-ask')).toBeNull());
    window.removeEventListener(SIGNED_IN_EVENT, heard);
  });
});
