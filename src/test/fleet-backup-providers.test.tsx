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
  it('phone apps (none): no Apple or Google anywhere, no "or", and no words promising them', async () => {
    const { container } = render(<><HomeSafety app={app([])} /><SignInSettings app={app([])} /></>);
    await screen.findByTestId('sign-in-settings');
    expect(texts().join('|')).not.toMatch(/Apple|Google/);
    expect(container.textContent).not.toMatch(/Apple|Google|\bor\b/);
  });
  it('website (Google only): Google first with its G, then "or", then email and Continue; Apple never', async () => {
    const { container } = render(<SignInSettings app={app(['google'])} />);
    await screen.findByTestId('sign-in-settings');
    expect(texts()).toEqual(['Continue with Google', 'Continue']);
    expect(screen.getByTestId('door-google').querySelector('svg path[fill="#4285F4"]')).toBeTruthy();
    expect(container.querySelector('.account-or')?.textContent).toBe('or');
    expect(texts().join('|')).not.toMatch(/Apple/);
  });
  it('iOS (Apple and Google): Apple first with its logo, then Google, the Guava order', async () => {
    render(<SignInSettings app={app(['apple', 'google'])} />);
    await screen.findByTestId('sign-in-settings');
    expect(texts()).toEqual(['Continue with Apple', 'Continue with Google', 'Continue']);
    expect(screen.getByTestId('door-apple').querySelector('svg')).toBeTruthy();
  });
  it('Settings: the backup code is retired from the screens (one account system, Dec 12)', () => {
    const src = readFileSync('src/components/aerd/fleet-backup-app.tsx', 'utf8');
    expect(src).not.toContain('<BackupCodeExtra');
    expect(src).toContain('<SignInSettings app={app} /><MergeProfilesAsk app={app} />');
  });
  it('every language has the new sign in wording, with no Apple or Google in it and no "never sold"', () => {
    for (const col of Object.values(BACKUP_STRINGS)) for (const k of ['signAskBody', 'signCardBody', 'signEmail', 'signEmailHelp', 'signOpen', 'signReturning', 'signDone', 'codeExtraTitle', 'codeExtraBody'] as const) {
      expect(col[k]).toBeTruthy(); expect(col[k]).not.toMatch(/Apple|Google|sold|vend/i);
    }
  });
  it('this app offers neither Apple nor Google (no sign in service on its website or in its apps)', () => {
    const src = readFileSync('src/components/aerd/fleet-backup-app.tsx', 'utf8');
    // None on this website; in the phone apps only native sign in with this app's own credentials, empty until they exist.
    // Google and Apple stay off on each surface until this app's own keys are set up there: never a dead button.
    expect(src).toContain("const OAUTH: OAuthSetup = { web: [], android: [], ios: [] };");
    expect(src).toContain('providers: providersFor(OAUTH, surface),');
  });
});
