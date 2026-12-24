/* HivesDaily shell copy (Matt, 18 Dec 2026), account email corrected 19 Dec 2026: the AERDaily/BroncDaily quiet-sync
   shell, tailored to HivesDaily. ONE branded sign-up email through Lovable's email service (no outside mailer), research
   off and adults only with no identified upload, sign-in pill and providers, delete and backup guards, HivesDaily's own
   payment IDs, and no leftover AERDaily/BroncDaily branding. Every check runs offline against fakes. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { render as renderEmail } from '@react-email/render';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { EMAIL_SUBJECTS, EMAIL_TEMPLATES } from '@/lib/email-templates/registry';
import { HIVES } from '@/lib/email-templates/hives-brand';
import { KeepSafe, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { askShown, storageState, uploadAllowed } from '@/lib/fleet-backup/backup-code';
import { providersFor } from '@/lib/fleet-backup/oauth';
import { countryResearchAllowed } from '@/lib/aerd-countries';
import { answerPopup, changeResearch } from '@/lib/aerd-consent';
import { RESEARCH_WORDING_VERSION } from '@/lib/aerd-consent-schema';
import { blankProfile, type Store } from '@/lib/aerd-store';

const src = (f: string) => readFileSync(f, 'utf8');
const SAMPLE = { siteName: 'HivesDaily', siteUrl: 'https://hivesdaily.com', recipient: 'a@b.co', confirmationUrl: 'https://backend.test/verify?t=1', token: '482913', email: 'a@b.co', newEmail: 'n@b.co', oldEmail: 'a@b.co' };
const html = (type: string, props: Record<string, string | undefined> = SAMPLE) => renderEmail(React.createElement(EMAIL_TEMPLATES[type]!, props));

describe('1. exactly one branded HivesDaily sign-up email, through Lovable’s email service only', () => {
  it('the sign-up email is the welcome and the way in: logo, code first, confirm button, one first step, signed just Matt (Dec 24)', async () => {
    const m = await html('signup');
    expect(EMAIL_SUBJECTS['signup']).toBe('Welcome to HivesDaily — your sign-in code');
    expect(m).toContain('https://hivesdaily.com/hivesdaily-email-logo.png');
    expect(m).toContain('Welcome to HivesDaily');
    expect(m).toContain('482913');
    expect(m.indexOf('482913')).toBeLessThan(m.indexOf('Confirm and open HivesDaily'));
    expect(m).toContain('href="https://backend.test/verify?t=1"');
    expect(m).toMatch(/Take care,<br\/?>Matt/);
    expect(m).not.toContain('Helping Groups');
    expect(m).toContain('Your data is never sold.');
    expect(m).not.toMatch(/AERDaily|aerdaily|BroncDaily|broncdaily/);
  });
  it('without a code the sign-up email still works by its button alone', async () => {
    const m = await html('signup', { ...SAMPLE, token: undefined });
    expect(m).toContain('Press the button to confirm your email and open HivesDaily.');
    expect(m).not.toContain('Type this code');
  });
  it('every other account email uses the same HivesDaily look and shows the code', async () => {
    for (const type of ['magiclink', 'invite', 'recovery', 'email_change', 'reauthentication']) {
      const m = await html(type);
      expect(m).toContain('hivesdaily-email-logo.png');
      expect(m).toContain('482913');
      expect(m).toMatch(/Take care,<br\/?>Matt/);
      expect(EMAIL_SUBJECTS[type]).toMatch(/HivesDaily|Confirm/);
      expect(m).not.toMatch(/AERDaily|BroncDaily/);
    }
  });
  it('the Lovable auth email route sends every type from Hives Daily <hello@hivesdaily.com> on notify.hivesdaily.com', () => {
    const hook = src('src/routes/lovable/email/auth/webhook.ts');
    expect(hook).toContain("import { createAuthEmailHandler } from '@lovable.dev/email-js';");
    expect(hook).toContain("createFileRoute('/lovable/email/auth/webhook')");
    expect(hook).toContain("const SENDER_DOMAIN = 'notify.hivesdaily.com';");
    expect(hook).toContain("apiKey: process.env['LOVABLE_API_KEY']!");
    for (const t of ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'reauthentication']) expect(hook).toContain(`${t}: as('${t}')`);
    expect(HIVES.fromName).toBe('Hives Daily');
    expect(HIVES.fromAddress).toBe('hello@hivesdaily.com');
    expect(src('src/routes/lovable/email/auth/preview.ts')).toContain("authHeader !== 'Bearer ' + apiKey");
    expect(statSync('public/hivesdaily-email-logo.png').size).toBeGreaterThan(1000);
  });
  it('no second email from anywhere: no welcome call, no app mailer, sign up and sign in go straight to the backend', () => {
    // Dec 24: the one welcome for a Google or Apple account is asked for after sign in; the server decides (fleet-welcome.ts).
    const ui = src('src/lib/fleet-backup/ui.tsx');
    expect(ui).not.toMatch(/emailCodeCall/);
    const adapter = src('src/components/aerd/fleet-backup-app.tsx');
    const signUp = adapter.slice(adapter.indexOf('signUp: async'), adapter.indexOf('signIn: async'));
    expect(signUp).toContain('supabase.auth.signUp(');
    expect(signUp).not.toMatch(/fetch|HOSTED_ORIGIN|Call\(/);
    const route = src('src/routes/api/public/backup-code.ts');
    expect(route.replace(/\/\/ The welcome email[^\n]*\n[\s\S]*?welcome-email\.server[\s\S]*?\n      \}\n/, '')).not.toMatch(/email|welcome|password/i);
    for (const gone of ['src/lib/email-code.server.ts', 'src/lib/fleet-backup/email-code.ts', 'src/lib/hives-mail-brand.ts']) expect(() => statSync(gone)).toThrow();
  });
});

const store = (country: string, ageBand?: string): Store => {
  const p = { ...blankProfile(), country, ...(ageBand ? { researchAgeBand: ageBand } : {}) } as ReturnType<typeof blankProfile>;
  return { version: 1, active: p.id, profiles: [p] } as Store;
};


describe('2. research: off by default, adults only everywhere, nothing identified uploaded, withdrawal recorded', () => {
  it('off by default, and locked in every country until 18 or older is confirmed', () => {
    expect(store('CA', 'adult').research?.share ?? false).toBe(false);
    for (const c of ['US', 'CA', 'GB', 'IE', 'AU', 'NZ', 'other']) {
      expect(countryResearchAllowed(store(c).profiles[0]), c).toBe(false);
      expect(countryResearchAllowed(store(c, '16to17').profiles[0]), c).toBe(false);
      expect(countryResearchAllowed(store(c, 'adult').profiles[0]), c).toBe(true);
    }
    expect(countryResearchAllowed(store('', 'adult').profiles[0])).toBe(false);
    expect(changeResearch(store('GB', '13to14'), 'share', true).research?.share ?? false).toBe(false);
    expect(answerPopup(store('US'), true).research?.share ?? false).toBe(false);
  });
  it('saying yes to research never makes logs leave the device: not a reason to upload, and backup runs only for a signed-in account', () => {
    expect(storageState({ linked: false, codeSaved: false, researchShare: true })).toBe('device');
    expect(uploadAllowed({ linked: false, codeSaved: false, researchShare: true })).toBe(false);
    const ui = src('src/components/aerd/extras.tsx');
    const start = ui.indexOf('export async function ensureAutoBackup');
    const auto = ui.slice(start, ui.indexOf('\n', start)).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(auto).toContain("if(!isSignedInUser(session?.user))return 'no-account';");
    expect(auto).not.toMatch(/ensureSession|signInAnonymously|research/);
    // A dead session is signed out, never swapped for a new automatic account.
    const cu = ui.slice(ui.indexOf('async function currentUser'), ui.indexOf('function ensureSession'));
    expect(cu).not.toMatch(/ensureSession\(\)|signInAnonymously/);
  });
  it('turning research off is recorded with its time and wording version', () => {
    const on = changeResearch(store('CA', 'adult'), 'share', true, 'settings', '2026-12-18T10:00:00.000Z');
    const off = changeResearch(on, 'share', false, 'settings', '2026-12-18T11:00:00.000Z');
    expect(off.consentEvents!.at(-1)).toMatchObject({ type: 'share_disabled', at: '2026-12-18T11:00:00.000Z', wordingVersion: RESEARCH_WORDING_VERSION, shareAfter: false });
    expect(RESEARCH_WORDING_VERSION).toBe('research-v4-hives-2026-12-18');
  });
  it('no cure promise, no "shared now", no paid access; never sold (EN and FR)', () => {
    const ui = src('src/components/aerd/extras.tsx');
    const frMap = JSON.parse(src('src/lib/locales/fr-ca-map.json')) as Record<string, string>;
    const fr = Object.values(frMap).join('\n');
    expect(ui).not.toMatch(/one day a cure|Help change that|your logs, including the ones you have already made, are shared|share my anonymous logs|may pay|paid access|for access to this data/i);
    expect(fr).not.toMatch(/un jour un remède|peuvent payer|accès payant/i);
    for (const en of [
      'Your logs could help research.',
      'Thank you. Your choice is saved. Nothing is shared for research until a separate de-identified research store is in place, and you can turn it off any time in Settings.',
      'Yes, share my logs without my name',
      'Your personal data is never sold. We never share your information with advertisers or data brokers.',
    ]) { expect(ui).toContain(en); expect(frMap[en], en).toBeTruthy(); }
  });
});

describe('3. delete removes the server copy first, in order; a failed step stops the rest', () => {
  afterEach(() => { vi.doUnmock('@/integrations/supabase/client.server'); vi.resetModules(); });
  it('backup row, then consent records, then the account, then a second sweep', async () => {
    const order: string[] = [];
    let fail = '';
    vi.doMock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: {
      from: (t: string) => ({ delete: () => ({ eq: async (_c: string, v: string) => { order.push(`${t}:${v}`); return { error: t === fail ? { message: 'x' } : null }; } }) }),
      auth: { admin: { deleteUser: async (id: string) => { order.push(`auth:${id}`); return { error: fail === 'auth' ? { message: 'x' } : null }; } } },
    } }));
    const { deleteAccountData } = await import('@/lib/account-delete.server');
    expect(await deleteAccountData('u1')).toEqual({ ok: true });
    expect(order).toEqual(['user_backups:u1', 'consent_events:u1', 'auth:u1', 'user_backups:u1', 'consent_events:u1']);
    for (const [step, seen] of [['user_backups', ['user_backups:u2']], ['consent_events', ['user_backups:u2', 'consent_events:u2']], ['auth', ['user_backups:u2', 'consent_events:u2', 'auth:u2']]] as const) {
      order.length = 0; fail = step;
      await expect(deleteAccountData('u2')).rejects.toThrow();
      expect(order, step).toEqual(seen);
    }
  });
  it('this device is cleared only after the server says the account is gone', () => {
    const flow = src('src/lib/aerd-account.ts');
    expect(flow).toContain('if (outcome.ok) await deps.onDeleted();');
  });
  it('Delete everything on this phone also signs this phone out, so old logs cannot flow back (delete-all must not resurrect)', () => {
    const ui = src('src/components/aerd/extras.tsx');
    const all = ui.slice(ui.indexOf('export function DeleteAll'));
    const wipe = all.indexOf('localStorage.removeItem(STORAGE_KEY)'), out = all.indexOf("supabase.auth.signOut({scope:'local'})"), go = all.indexOf("window.location.assign('/')");
    expect(wipe).toBeGreaterThan(0); expect(out).toBeGreaterThan(wipe); expect(go).toBeGreaterThan(out);
  });
});

const base = (over: Partial<FleetBackupApp<unknown>> = {}): FleetBackupApp<unknown> => ({
  key: 'hives-test', name: 'HivesDaily', lang: 'en', origin: async () => '', token: async () => null, linked: async () => false, loggedDays: 1,
  store: null, parse: d => d, save: () => {}, push: async () => {}, join: {}, signIn: async () => {}, readOwnBackup: async () => null, accountId: async () => null, enterAccount: async () => {}, verifyEmailCode: async () => {}, verifyEmailLink: async () => {},
  ...over,
} as FleetBackupApp<unknown>);

describe('4. sign in: pill top right, Google with its G, Apple on iPhone only, email and password; Save logs asked once; quiet Home', () => {
  beforeEach(() => localStorage.clear());
  it('the header ends with the Sign in pill (right-most), which opens the account screen', () => {
    const shell = src('src/components/aerd/app-shell.tsx');
    const header = shell.slice(shell.indexOf('<header className="app-header">'), shell.indexOf('</header>'));
    expect(header.trim().endsWith("<HivesAccountButton onOpen={()=>open('account')}/></div>")).toBe(true);
    expect(shell).toContain("modal==='account'?<div className=\"stack\" data-testid=\"account-screen\"><HivesBackupSettings/><AccountPanel/></div>");
    expect(src('src/styles.css')).toMatch(/\.header-sign-in \{[^}]*border-radius:999px/);
    expect(src('src/components/aerd/fleet-backup-app.tsx')).toContain('className="header-sign-in" data-testid="header-sign-in"');
  });
  it('Google on the web and Android; Apple and Google on iPhone; never Apple on the web or Android', () => {
    expect(src('src/components/aerd/fleet-backup-app.tsx')).toContain("const OAUTH: OAuthSetup = { web: ['google'], android: ['google'], ios: [] };");
    const OAUTH = { web: ['google' as const], android: ['google' as const], ios: ['apple' as const, 'google' as const] };
    expect(providersFor(OAUTH, 'web')).toEqual(['google']);
    expect(providersFor(OAUTH, 'android')).toEqual(['google']);
    expect(providersFor(OAUTH, 'ios')).toEqual(['apple', 'google']);
  });
  it('the account screen shows Continue with Google with the four-colour G, no Apple on the web, and the email and password door', async () => {
    const door = { signUp: vi.fn(async () => 'confirm' as const), signIn: vi.fn(async () => {}), forgot: vi.fn(async () => {}), resetEnter: vi.fn(async () => {}), setPassword: vi.fn(async () => {}) };
    render(<KeepSafe app={base({ providers: ['google'], password: door })} onDone={() => {}} />);
    const g = await screen.findByTestId('door-google');
    expect(g.textContent).toContain('Continue with Google');
    const fills = [...g.querySelectorAll('svg path')].map(p => p.getAttribute('fill'));
    expect(fills).toEqual(expect.arrayContaining(['#4285F4', '#34A853', '#FBBC05', '#EA4335']));
    expect(screen.queryByTestId('door-apple')).toBeNull();
    expect(document.querySelector('input[type=password]')).not.toBeNull();
    fireEvent.click(screen.getByTestId('door-swap'));
    expect(document.querySelector('input[type=password]')).toBeNull();
  });
  it('Save your logs is asked once, and Home carries no card that asks again', async () => {
    const r = render(<KeepSafe app={base()} onDone={() => {}} />);
    await screen.findByTestId('keep-safe');
    expect(askShown(localStorage, 'hives-test')).toBe(true);
    r.unmount();
    const adapter = src('src/components/aerd/fleet-backup-app.tsx');
    expect(adapter).toContain("if (!askShown(localStorage, FLEET_KEY) && homeSafety(localStorage, FLEET_KEY, false, app.loggedDays) === 'ask') { markAskShown(localStorage, FLEET_KEY); open('keep-safe'); }");
    expect(adapter).not.toMatch(/<HomeSafety /);
    expect(src('src/components/aerd/pages.tsx')).not.toMatch(/HivesBackupReminder|HomeSafety/);
    const shell = src('src/components/aerd/app-shell.tsx');
    expect(shell).toContain("!askShown(localStorage,FLEET_KEY))open('keep-safe');");
  });
});

const walk = (d: string): string[] => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const shipped = () => [...walk('src'), ...walk('public')].filter(f => /\.(ts|tsx|json|css|html|webmanifest)$/.test(f) && !f.includes('/test/') && !f.endsWith('routeTree.gen.ts'));

describe('5. HivesDaily’s own payments and IDs; no leftover AERDaily or BroncDaily branding', () => {
  it('the web support links are HivesDaily’s own, never AERDaily’s or BroncDaily’s, and no code sets a statement descriptor', () => {
    const ui = src('src/components/aerd/extras.tsx');
    for (const own of ['dRm8wP28tbqIc6M7zjenS0l', 'dRm9ATeVf7as0o4dXHenS0m', 'fZuaEXcN7bqI8UAaLvenS0n', 'eVq9ATfZjbqI0o4bPzenS0o']) expect(ui).toContain(`https://buy.stripe.com/${own}`);
    const sisters = ['bJe9AT3cx3Ygb2I8DnenS05', '6oUeVd6oJ7as7QwcTDenS06', '8x2dR9fZj66o6Ms8DnenS07', '5kQaEXfZjgL26Ms7zjenS08', 'fZu14n00l8ew5Iog5PenS0a', '28E3cvfZjbqIfiY9HrenS0b', '6oU6oHfZj66oeeU7zjenS0c', 'fZubJ19AVamE7Qw5rbenS09'];
    for (const f of shipped()) {
      const s = src(f);
      for (const id of sisters) expect(s, f).not.toContain(id);
      expect(s, f).not.toMatch(/statement_descriptor|statementDescriptor/);
      for (const line of s.split('\n').filter(l => /stripe|checkout|payment_intent|price_|prod_/i.test(l))) expect(line, f).not.toMatch(/AERDAILY|BRONCDAILY/i);
    }
  });
  it('no AERDaily or BroncDaily app ID, domain, scheme, export folder, logo or share card in what ships', () => {
    for (const f of shipped()) {
      const s = src(f);
      expect(s, f).not.toMatch(/com\.(aerdaily|broncdaily)\.app|aerdaily\.com\/|broncdaily\.com|aerdaily-exports|broncdaily-exports|aerdaily-email-logo|broncdaily-email-logo|aerdaily-share-card|broncdaily-logo/);
    }
    expect(src('src/lib/aerd-export.ts')).toContain('`hivesdaily-exports/');
    expect(src('capacitor.config.ts')).toContain("appId: 'com.hivesdaily.app'");
  });
});
