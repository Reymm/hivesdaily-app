import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HomeSafety, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { storedCode } from '@/lib/fleet-backup/backup-code';

const app = (loggedDays: number, lang: FleetBackupApp<unknown>['lang'] = 'en', linked = false): FleetBackupApp<unknown> => ({
  key: 'h', name: 'N-ERD Daily', lang, origin: async () => '', token: async () => null, linked: async () => linked, loggedDays,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  providers: [],
});

describe('Home sign in (owner decision Dec 12: one screen, never block)', () => {
  beforeEach(() => localStorage.clear());
  it('until signed in: one small strip, no code is made, and its Sign in opens the one account screen', async () => {
    const { container } = render(<HomeSafety app={app(0)} />);
    const strip = await screen.findByTestId('safety-reminder');
    expect(strip.textContent).toBe('Not signed in. Your logs are only on this device.Sign in');
    expect(screen.queryByTestId('safety-ask')).toBeNull();
    expect(storedCode(localStorage, 'h')).toBeNull();
    fireEvent.click(screen.getByText('Sign in'));
    await screen.findByTestId('safety-ask');
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Continue', 'Not now']);
    expect(container.textContent).not.toMatch(/backup code|password/i);
  });
  it('"Not now" folds it back into the small strip', async () => {
    render(<HomeSafety app={app(1)} />);
    fireEvent.click(await screen.findByText('Sign in'));
    fireEvent.click(await screen.findByText('Not now'));
    expect(await screen.findByTestId('safety-reminder')).toBeTruthy();
    expect(screen.queryByTestId('safety-ask')).toBeNull();
  });
  it('signed in: nothing on Home, ever', async () => {
    const { container } = render(<HomeSafety app={app(9, 'en', true)} />);
    await new Promise(r => setTimeout(r, 20));
    expect(container.textContent).toBe('');
  });
  it('one language per screen: Spanish screen is all Spanish', async () => {
    const { container } = render(<HomeSafety app={app(1, 'es')} />);
    fireEvent.click(await screen.findByText('Entrar'));
    await screen.findByTestId('safety-ask');
    expect(container.textContent).toContain('Guarda tus registros');
    expect(container.textContent).not.toMatch(/\b(Sign|Continue|Use|Not now|logs|email)\b/);
  });
});
