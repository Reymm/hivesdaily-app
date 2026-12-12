import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { KeepSafe, SIGNED_IN_EVENT, StorageLine, StorageNote, pendingSignInKey, sendEmailSignIn, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { codeKeys, homeSafety, markNotNow, storageState, uploadAllowed } from '@/lib/fleet-backup/backup-code';
import { emailCodeOf, isSignedInUser, parseEmailLink } from '@/lib/fleet-backup/client';
import { BACKUP_STRINGS } from '@/lib/fleet-backup/strings';

const base = (over: Partial<FleetBackupApp<unknown>> = {}): FleetBackupApp<unknown> => ({
  key: 's', name: 'AERDaily', lang: 'en', origin: async () => '', token: async () => null, linked: async () => false, loggedDays: 0,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  providers: [], ...over,
});
const LINK = 'https://abc.supabase.co/auth/v1/verify?token=0123456789abcdef0123456789abcdef&type=signup&redirect_to=https://aerdaily.com';

/** The app's own code email is not set up in these tests (the backend's own email is used), unless a test says so. */
const noMailer = () => vi.fn(async () => new Response(JSON.stringify({ ok: false, kind: 'no-mailer', message: 'no mailer' }), { status: 503 }));
const door = (name: 'sign-up' | 'sign-in' | 'forgot', email = 'a@b.c') => {
  fireEvent.click(screen.getByTestId(`door-${name}`));
  fireEvent.change(screen.getByRole('textbox', { name: 'Your email' }), { target: { value: email } });
  fireEvent.click(screen.getByText('Email me a code'));
};

describe('simplified account pattern (owner decision, Dec 12)', () => {
  beforeEach(() => { localStorage.clear(); globalThis.fetch = noMailer() as unknown as typeof fetch; });

  it('nothing leaves the device before a sign in, a saved backup code or research sharing', () => {
    expect(uploadAllowed({ linked: false, codeSaved: false, researchShare: false })).toBe(false);
    expect(uploadAllowed({ linked: true, codeSaved: false, researchShare: false })).toBe(true);
    expect(uploadAllowed({ linked: false, codeSaved: true, researchShare: false })).toBe(true);
    expect(uploadAllowed({ linked: false, codeSaved: false, researchShare: true })).toBe(true);
    expect(uploadAllowed({ linked: false, codeSaved: false, researchShare: false, silentBackup: true })).toBe(true);
    expect(storageState({ linked: false, codeSaved: false, researchShare: false, silentBackup: true })).toBe('unsigned');
    expect(storageState({ linked: true, codeSaved: true, researchShare: true })).toBe('account');
  });

  it('the footer says where the logs are: this phone, this browser, or the account', async () => {
    const { container, rerender } = render(<StorageLine app={base({ native: true })} />);
    await waitFor(() => expect(container.textContent).toBe('Private by default. Saved on this phone only.'));
    rerender(<StorageLine app={base({ native: false, key: 's2' })} />);
    await waitFor(() => expect(container.textContent).toBe('Private by default. Saved in this browser only.'));
    rerender(<StorageLine app={base({ native: false, key: 's3', linked: async () => true })} />);
    await waitFor(() => expect(container.textContent).toBe('Private by default. Backed up to your account.'));
  });

  it('a quiet code made for a sign in is not a backup claim; a code the person saved is', async () => {
    localStorage.setItem(codeKeys('s').code, JSON.stringify([1, 2, 3, 4, 5, 6, 7]));
    const a = render(<StorageLine app={base({ native: true })} />);
    await waitFor(() => expect(a.container.textContent).toBe('Private by default. Saved on this phone only.'));
    a.unmount();
    localStorage.setItem(codeKeys('s').savedAt, '2026-12-12T10:00:00Z');
    const b = render(<StorageLine app={base({ native: true })} />);
    // The backup code is retired from the screens (one account system): a saved code reads as not signed in yet.
    await waitFor(() => expect(b.container.textContent).toBe('Private by default. Not signed in yet.'));
  });

  it('Settings before a sign in: plain words, no backup claim', async () => {
    const { container } = render(<StorageNote app={base()} />);
    await screen.findByTestId('storage-note');
    expect(container.textContent).toContain('saved on this device only until you sign in');
    expect(container.textContent).not.toMatch(/automatic/i);
  });

  it('no wording in any language says backed up automatically', () => {
    for (const col of Object.values(BACKUP_STRINGS)) for (const v of Object.values(col)) expect(v).not.toMatch(/back(ed|s)? up automatically|automatisch gesichert|respaldan automáticamente|sauvegardent automatiquement/i);
  });

  it('setup ends with the ask: email first, Not now always; Not now leaves the small card on Home', async () => {
    const done = vi.fn();
    const { container, unmount } = render(<KeepSafe app={base()} onDone={done} />);
    expect(container.textContent).toContain('Right now your logs are saved on this device only.');
    expect(container.textContent).toContain('Used AERDaily before? Sign in and your logs come back.');
    expect(screen.getByText('Sign up')).toBeTruthy();
    expect(screen.getByText('Sign in')).toBeTruthy();
    expect(screen.getByText('Forgot password?')).toBeTruthy();
    expect(screen.queryByText('Continue with Google')).toBeNull();
    fireEvent.click(screen.getByText('Not now'));
    expect(done).toHaveBeenCalled();
    unmount();
    expect(homeSafety(localStorage, 's', false, 0)).toBe('reminder');
  });

  it('Apple and Google show only where they can finish', () => {
    render(<KeepSafe app={base({ providers: ['google'] })} onDone={() => {}} />);
    expect(screen.getByText('Continue with Google')).toBeTruthy();
    expect(screen.queryByText('Continue with Apple')).toBeNull();
  });

  it('signing in at setup closes it and joins the logs', async () => {
    let signedIn = false;
    const done = vi.fn();
    const verifyEmailCode = vi.fn(async () => { signedIn = true; });
    render(<KeepSafe app={base({ emailCode: true, linked: async () => signedIn, verifyEmailCode })} onDone={done} />);
    door('sign-in');
    fireEvent.change(await screen.findByLabelText('The code from the email'), { target: { value: '12 34 56' } });
    fireEvent.click(screen.getByText('Sign in with the code'));
    await waitFor(() => expect(verifyEmailCode).toHaveBeenCalledWith('a@b.c', '123456', 'restore'));
    await waitFor(() => expect(done).toHaveBeenCalled());
  });

  it('link-only email: the screen says the first email may ask to confirm the sign-up, and takes the pasted link', async () => {
    let signedIn = false;
    const heard = vi.fn(); window.addEventListener(SIGNED_IN_EVENT, heard);
    const verifyEmailLink = vi.fn(async () => { signedIn = true; });
    const { container } = render(<KeepSafe app={base({ linked: async () => signedIn, verifyEmailLink })} onDone={() => {}} />);
    door('sign-up');
    expect(await screen.findByText(/confirm your sign-up: that button signs you in too/)).toBeTruthy();
    expect(screen.queryByLabelText('The code from the email')).toBeNull();
    fireEvent.click(screen.getByText('Did the link open somewhere else? Paste it here'));
    fireEvent.change(screen.getByLabelText('The link from the email'), { target: { value: `Tap here: ${LINK}` } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' }).at(-1)!);
    await waitFor(() => expect(verifyEmailLink).toHaveBeenCalledWith('0123456789abcdef0123456789abcdef', 'signup'));
    await waitFor(() => expect(heard).toHaveBeenCalled());
    window.removeEventListener(SIGNED_IN_EVENT, heard);
  });

  it('a pasted link with no token says so and changes nothing', async () => {
    const verifyEmailLink = vi.fn(async () => {});
    render(<KeepSafe app={base({ verifyEmailLink })} onDone={() => {}} />);
    door('sign-in');
    fireEvent.click(await screen.findByText('Did the link open somewhere else? Paste it here'));
    fireEvent.change(screen.getByLabelText('The link from the email'), { target: { value: 'https://aerdaily.com/' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' }).at(-1)!);
    await new Promise(r => setTimeout(r, 20));
    expect(verifyEmailLink).not.toHaveBeenCalled();
  });

  it('a new device gets no automatic account and no quiet code before signing in', async () => {
    const token = vi.fn(async () => 'tok');
    await sendEmailSignIn(base({ token, accountId: async () => null }), 'a@b.c');
    expect(token).not.toHaveBeenCalled();
    expect(localStorage.getItem(codeKeys('s').code)).toBeNull();
    expect(localStorage.getItem(pendingSignInKey('s'))).toBe('1');
  });

  it('a device with an older automatic account gets a quiet code, so sign in can claim that account', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })) as typeof fetch;
    await sendEmailSignIn(base({ token: async () => 'tok', accountId: async () => 'anon-1' }), 'a@b.c');
    globalThis.fetch = origFetch;
    expect(localStorage.getItem(codeKeys('s').code)).not.toBeNull();
    expect(localStorage.getItem(codeKeys('s').savedAt)).toBeNull();
  });

  it('Home: an update that never saw the setup ask gets it after a check in; Not now at setup shows the small card', () => {
    expect(homeSafety(localStorage, 's', false, 0)).toBe('none');
    expect(homeSafety(localStorage, 's', false, 1)).toBe('ask');
    markNotNow(localStorage, 's');
    expect(homeSafety(localStorage, 's', false, 0)).toBe('reminder');
    expect(homeSafety(localStorage, 's', true, 5)).toBe('none');
  });

  it('reads codes and links', () => {
    expect(emailCodeOf('123 456')).toBe('123456');
    expect(emailCodeOf('abc')).toBeNull();
    expect(parseEmailLink(LINK)).toEqual({ tokenHash: '0123456789abcdef0123456789abcdef', type: 'signup' });
    expect(parseEmailLink(LINK.replace('type=signup', 'type=magiclink').replace(/&/g, '&amp;'))?.type).toBe('magiclink');
    expect(parseEmailLink('https://x.co/auth/v1/verify?token=pkce_abcdefabcdef&type=magiclink')).toBeNull();
    expect(parseEmailLink('no link here')).toBeNull();
    expect(isSignedInUser({ is_anonymous: true })).toBe(false);
    expect(isSignedInUser({ email: 'x@backup-code.invalid' })).toBe(false);
    expect(isSignedInUser({ email: 'a@b.c' })).toBe(true);
  });
});
