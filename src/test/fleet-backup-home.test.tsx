import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HomeSafety, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { storedCode } from '@/lib/fleet-backup/backup-code';

const app = (loggedDays: number, lang: FleetBackupApp<unknown>['lang'] = 'en'): FleetBackupApp<unknown> => ({
  key: 'h', name: 'N-ERD Daily', lang, origin: async () => '', token: async () => null, linked: async () => false, loggedDays,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {},
});

describe('Home safety ask (owner order: not at setup; later; Apple or Google first)', () => {
  beforeEach(() => localStorage.clear());
  it('shows nothing before a few days are logged, and makes no code', async () => {
    const { container } = render(<HomeSafety app={app(1)} />);
    await new Promise(r => setTimeout(r, 20));
    expect(container.textContent).toBe('');
    expect(storedCode(localStorage, 'h')).toBeNull();
  });
  it('then one calm screen: Apple and Google lead, email next, the code only when asked for', async () => {
    render(<HomeSafety app={app(3)} />);
    await screen.findByTestId('safety-ask');
    const buttons = screen.getAllByRole('button').map(b => b.textContent);
    expect(buttons.slice(0, 3)).toEqual(['Continue with Apple', 'Continue with Google', 'Use my email instead']);
    expect(screen.queryByTestId('backup-code-words')).toBeNull();
    expect(storedCode(localStorage, 'h')).toBeNull();
    fireEvent.click(screen.getByText('No Apple, Google or email? Use a backup code'));
    await waitFor(() => expect(screen.getByTestId('backup-code-words').textContent!.split(' ')).toHaveLength(7));
  });
  it('the next time Home opens it is the gentle reminder, not the ask', async () => {
    render(<HomeSafety app={app(3)} />); await screen.findByTestId('safety-ask');
    render(<HomeSafety app={app(4)} />);
    expect(await screen.findByTestId('safety-reminder')).toBeTruthy();
  });
  it('one language per screen: Spanish screen is all Spanish', async () => {
    const { container } = render(<HomeSafety app={app(3, 'es')} />);
    await screen.findByTestId('safety-ask');
    expect(container.textContent).toContain('Protege tus registros');
    expect(container.textContent).not.toMatch(/\b(Continue|Use|Not now|logs)\b/);
  });
});
