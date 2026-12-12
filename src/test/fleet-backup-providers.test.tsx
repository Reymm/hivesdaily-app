import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { BackupCodeExtra, HomeSafety, SignInSettings, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { BACKUP_STRINGS } from '@/lib/fleet-backup/strings';

const app = (providers?: ('apple' | 'google')[], lang: FleetBackupApp<unknown>['lang'] = 'en'): FleetBackupApp<unknown> => ({
  key: 'a', name: 'AERDaily', lang, origin: async () => '', token: async () => null, linked: async () => false, loggedDays: 3,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  ...(providers ? { providers } : {}),
});
const texts = () => screen.getAllByRole('button').map(b => b.textContent);

describe('Apple and Google only where they can finish; email leads everywhere', () => {
  beforeEach(() => localStorage.clear());
  it('phone apps (none): no Apple or Google anywhere, and no words promising them', async () => {
    const { container } = render(<><HomeSafety app={app([])} /><SignInSettings app={app([])} /></>);
    await screen.findByTestId('safety-ask'); await screen.findByTestId('sign-in-settings');
    expect(texts().join('|')).not.toMatch(/Apple|Google/);
    expect(container.textContent).not.toMatch(/Apple|Google/);
  });
  it('website (Google only): email first, then Google; Apple never', async () => {
    render(<HomeSafety app={app(['google'])} />);
    await screen.findByTestId('safety-ask');
    expect(texts().slice(0, 2)).toEqual(['Sign in with email', 'Sign in with Google']);
    expect(texts().join('|')).not.toMatch(/Apple/);
  });
  it('Settings: no Join screen, and the backup code is folded away as an extra', async () => {
    const { container } = render(<BackupCodeExtra app={app([])} />);
    expect(screen.getByTestId('backup-code-extra').tagName).toBe('DETAILS');
    expect(container.textContent).toContain('Backup code (optional)');
    expect(screen.queryByTestId('join-logs')).toBeNull();
    expect(container.textContent).not.toMatch(/another device|Join/);
  });
  it('every language has the new sign in wording, with no Apple or Google in it and no "never sold"', () => {
    for (const col of Object.values(BACKUP_STRINGS)) for (const k of ['signAskBody', 'signCardBody', 'signEmail', 'signEmailHelp', 'signOpen', 'signReturning', 'signDone', 'codeExtraTitle', 'codeExtraBody'] as const) {
      expect(col[k]).toBeTruthy(); expect(col[k]).not.toMatch(/Apple|Google|sold|vend/i);
    }
  });
  it('this app offers neither Apple nor Google (no sign in service on its website or in its apps)', () => {
    const src = readFileSync('src/components/aerd/fleet-backup-app.tsx', 'utf8');
    // None on this website; in the phone apps only native sign in with this app's own credentials, empty until they exist.
    expect(src).toContain('    providers: native === true ? NATIVE_SIGN_IN : [],');
    expect(src).toContain("const NATIVE_SIGN_IN: ('apple' | 'google')[] = [];");
  });
});
