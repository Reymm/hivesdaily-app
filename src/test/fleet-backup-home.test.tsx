import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HomeSafety, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { REASK_AFTER_DAYS, storedCode } from '@/lib/fleet-backup/backup-code';

const app = (loggedDays: number, lang: FleetBackupApp<unknown>['lang'] = 'en', linked = false): FleetBackupApp<unknown> => ({
  key: 'h', name: 'N-ERD Daily', lang, origin: async () => '', token: async () => null, linked: async () => linked, loggedDays,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  providers: [],
});

describe('Home sign in (owner decision Dec 11: sign in early, never block)', () => {
  beforeEach(() => localStorage.clear());
  it('before the first check in: only one quiet line for someone who used the app before, and no code is made', async () => {
    render(<HomeSafety app={app(0)} />);
    const line = await screen.findByTestId('safety-returning');
    expect(line.textContent).toBe('Used N-ERD Daily before? Sign in to bring your logs back.');
    expect(screen.queryByTestId('safety-ask')).toBeNull();
    expect(storedCode(localStorage, 'h')).toBeNull();
    fireEvent.click(line);
    expect(await screen.findByRole('textbox', { name: 'Your email' })).toBeTruthy();
  });
  it('right after the first check in: the ask, email first, honest about what happens without it, no code on Home', async () => {
    const { container } = render(<HomeSafety app={app(1)} />);
    await screen.findByTestId('safety-ask');
    expect(container.textContent).toContain('Your logs are saved on this device only.');
    expect(screen.getByRole('textbox', { name: 'Your email' })).toBeTruthy();
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Sign in with email', 'Not now']);
    expect(container.textContent).not.toMatch(/backup code/i);
    expect(storedCode(localStorage, 'h')).toBeNull();
  });
  it('"Not now" folds it into a small card that stays on Home; its button opens the sign in again', async () => {
    render(<HomeSafety app={app(1)} />);
    fireEvent.click(await screen.findByText('Not now'));
    const card = await screen.findByTestId('safety-reminder');
    expect(card.textContent).toContain('Not signed in yet.');
    render(<HomeSafety app={app(5)} />);
    await waitFor(() => expect(screen.getAllByTestId('safety-reminder')).toHaveLength(2));
    fireEvent.click(screen.getAllByText('Sign in')[0]!);
    expect(await screen.findByTestId('safety-ask')).toBeTruthy();
  });
  it(`the full ask comes back calmly, ${REASK_AFTER_DAYS} days after "Not now"`, async () => {
    localStorage.setItem('h-safety-not-now', new Date(Date.now() - REASK_AFTER_DAYS * 86_400_000 - 1000).toISOString());
    render(<HomeSafety app={app(9)} />);
    expect(await screen.findByTestId('safety-ask')).toBeTruthy();
  });
  it('signed in: nothing on Home, ever', async () => {
    const { container } = render(<HomeSafety app={app(9, 'en', true)} />);
    await new Promise(r => setTimeout(r, 20));
    expect(container.textContent).toBe('');
  });
  it('one language per screen: Spanish screen is all Spanish', async () => {
    const { container } = render(<HomeSafety app={app(1, 'es')} />);
    await screen.findByTestId('safety-ask');
    expect(container.textContent).toContain('Protege tus registros');
    expect(container.textContent).not.toMatch(/\b(Sign|Continue|Use|Not now|logs|email)\b/);
  });
});
