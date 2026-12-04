import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { HomeSafety, LinkSignIn, RestoreLogs, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { BACKUP_STRINGS } from '@/lib/fleet-backup/strings';

const app = (providers?: ('apple' | 'google')[], lang: FleetBackupApp<unknown>['lang'] = 'en'): FleetBackupApp<unknown> => ({
  key: 'a', name: 'AERDaily', lang, origin: async () => '', token: async () => null, linked: async () => false, loggedDays: 3,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {},
  ...(providers ? { providers } : {}),
});
const texts = () => screen.getAllByRole('button').map(b => b.textContent);

describe('QA 5: Apple and Google only where they can finish', () => {
  beforeEach(() => localStorage.clear());
  it('phone apps (none): no Apple or Google anywhere, and no words promising them', async () => {
    const { container } = render(<><HomeSafety app={app([])} /><LinkSignIn app={app([])} /><RestoreLogs app={app([])} /></>);
    await screen.findByTestId('safety-ask');
    expect(texts().join('|')).not.toMatch(/Apple|Google/);
    expect(container.textContent).not.toMatch(/Apple|Google/);
    expect(container.textContent).toContain('Link your email, and your logs come back');
    expect(container.textContent).toContain('No email? Use a backup code');
  });
  it('website (Google only): Google shows, Apple does not', async () => {
    render(<><HomeSafety app={app(['google'])} /><LinkSignIn app={app(['google'])} /></>);
    await screen.findByTestId('safety-ask');
    expect(texts()).toContain('Continue with Google');
    expect(texts().join('|')).not.toMatch(/Apple/);
  });
  it('apps that do not say (the sisters) keep both, unchanged', async () => {
    render(<HomeSafety app={app()} />);
    await screen.findByTestId('safety-ask');
    expect(texts().slice(0, 2)).toEqual(['Continue with Apple', 'Continue with Google']);
  });
  it('every language has the email-only wording', () => {
    for (const col of Object.values(BACKUP_STRINGS)) for (const k of ['reminderBodyNoOAuth', 'linkBodyNoOAuth', 'askBodyNoOAuth', 'askCodeFallbackNoOAuth'] as const) {
      expect(col[k]).toBeTruthy(); expect(col[k]).not.toMatch(/Apple|Google/);
    }
  });
  it('this app offers neither Apple nor Google (no sign in service on its website or in its apps)', () => {
    expect(readFileSync('src/components/aerd/fleet-backup-app.tsx', 'utf8')).toContain('    providers: [],');
  });
});
