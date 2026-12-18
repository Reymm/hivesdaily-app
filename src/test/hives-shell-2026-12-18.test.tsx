/* HivesDaily shell copy (Matt, 18 Dec 2026): the AERDaily/BroncDaily quiet-sync shell, tailored to HivesDaily.
   One welcome email, research off and adults only with no identified upload, sign-in pill and providers, delete and
   backup guards, HivesDaily's own payment IDs, and no leftover AERDaily/BroncDaily branding. Every check runs offline
   against fakes: nothing here calls a real backend, mailer or payment page. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  adminEmailDeps, resendMailer, sendEmailCode, sendPasswordSignup, sendWelcome, welcomeMail, type EmailDeps, type Mail,
} from '@/lib/fleet-backup/email-code';
import { hivesMail, safeRedirect } from '@/lib/email-code.server';
import { passwordSignupCall } from '@/lib/fleet-backup/client';
import { KeepSafe, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { askShown, storageState, uploadAllowed } from '@/lib/fleet-backup/backup-code';
import { providersFor } from '@/lib/fleet-backup/oauth';
import { countryResearchAllowed } from '@/lib/aerd-countries';
import { answerPopup, changeResearch } from '@/lib/aerd-consent';
import { RESEARCH_WORDING_VERSION } from '@/lib/aerd-consent-schema';
import { blankProfile, type Store } from '@/lib/aerd-store';

const HIVES = hivesMail('en');
const NOW = Date.parse('2026-12-18T12:00:00Z');
const src = (f: string) => readFileSync(f, 'utf8');

/** A fake backend user store and inbox. The inbox keeps Resend's rule: one delivery per idempotency key. */
function world() {
  const users = new Map<string, { id: string; meta: Record<string, unknown>; password?: string }>();
  const inbox: Mail[] = [];
  const keys = new Set<string>();
  const send = async (m: Mail) => { if (m.key && keys.has(m.key)) return; if (m.key) keys.add(m.key); inbox.push(m); };
  const deps: EmailDeps = {
    async otp(email) {
      let u = users.get(email), created = false;
      if (!u) { u = { id: `u${users.size + 1}`, meta: {} }; users.set(email, u); created = true; }
      return { code: '123456', userId: u.id, meta: { ...u.meta }, created };
    },
    async signupPassword(email, password, redirectTo) {
      if (users.has(email)) return 'taken';
      const u = { id: `u${users.size + 1}`, meta: {}, password }; users.set(email, u);
      return { link: `https://backend.test/verify?redirect_to=${encodeURIComponent(redirectTo)}`, userId: u.id, meta: {} };
    },
    async setMeta(id, meta) { for (const u of users.values()) if (u.id === id) u.meta = meta; },
    send,
    now: () => NOW,
  };
  const user = (email: string) => { const u = users.get(email)!; return { id: u.id, email, created_at: new Date(NOW - 60_000).toISOString(), app_metadata: { ...u.meta } }; };
  return { users, inbox, deps, user };
}

describe('1. exactly one branded HivesDaily welcome email per new user', () => {
  it('password sign up: ONE email, the welcome with the confirm button, small HivesDaily logo, signed Matt / Helping Groups', async () => {
    const w = world();
    expect(await sendPasswordSignup(w.deps, HIVES, 'pw@example.com', 'long-enough-1', 'https://hivesdaily.com', true)).toEqual({ ok: true, sent: true });
    expect(w.inbox).toHaveLength(1);
    const m = w.inbox[0]!;
    expect(m.subject).toBe('Welcome to HivesDaily');
    expect(m.key).toBe('welcome-u1');
    expect(m.text).toContain('Press the button to confirm your email and open HivesDaily.');
    expect(m.text.trim().endsWith('Take care,\nMatt\nHelping Groups')).toBe(true);
    expect(m.html).toContain('<img src="https://hivesdaily.com/hivesdaily-email-logo.png" alt="HivesDaily" width="140" height="48"');
    expect(m.html).toContain('>Confirm and open HivesDaily</a>');
    expect(m.html).toContain('Helping Groups');
    expect(m.html).not.toMatch(/AERDaily|aerdaily|BroncDaily|broncdaily/);
    expect(w.users.get('pw@example.com')!.meta['fleet_welcomed']).toBe(NOW);
    // After the confirm link, the app asks for the welcome: already welcomed, so nothing goes out.
    expect(await sendWelcome(w.deps, HIVES, w.user('pw@example.com'), true)).toEqual({ ok: true, sent: false });
    // A double sign up with the same address sends nothing.
    expect(await sendPasswordSignup(w.deps, HIVES, 'pw@example.com', 'another-pass-1', 'https://hivesdaily.com', true)).toMatchObject({ ok: false, kind: 'taken' });
    expect(w.inbox).toHaveLength(1);
  });
  it('weak password, bad address and no mailer send nothing (the app then uses the backend’s own sign up: still one email)', async () => {
    const w = world();
    expect(await sendPasswordSignup(w.deps, HIVES, 'short@example.com', 'short', 'https://hivesdaily.com', true)).toMatchObject({ ok: false, kind: 'weak' });
    expect(await sendPasswordSignup(w.deps, HIVES, 'not-an-email', 'long-enough-1', 'https://hivesdaily.com', true)).toMatchObject({ ok: false, kind: 'bad-email' });
    expect(await sendPasswordSignup(w.deps, HIVES, 'nomail@example.com', 'long-enough-1', 'https://hivesdaily.com', false)).toMatchObject({ ok: false, kind: 'no-mailer' });
    expect(await sendWelcome(w.deps, HIVES, { id: 'x', email: 'g@example.com', created_at: new Date(NOW).toISOString() }, false)).toEqual({ ok: true, sent: false });
    expect(w.inbox).toHaveLength(0);
  });
  it('email code sign up: the new address gets the welcome WITH its code; a returning address gets the plain code, never a second welcome', async () => {
    const w = world();
    await sendEmailCode(w.deps, HIVES, 'new@example.com', true);
    w.users.get('new@example.com')!.meta['fleet_code_sends'] = [];
    await sendEmailCode(w.deps, HIVES, 'new@example.com', true);
    expect(w.inbox.map(m => m.subject)).toEqual(['Welcome to HivesDaily', '123456 is your HivesDaily code']);
    expect(w.inbox[0]!.text).toContain('123456');
    expect(await sendWelcome(w.deps, HIVES, w.user('new@example.com'), true)).toEqual({ ok: true, sent: false });
    expect(w.inbox).toHaveLength(2);
  });
  it('Google or Apple sign in: one welcome; retries and two tabs racing still deliver one (idempotency key welcome-<id>)', async () => {
    const w = world();
    w.users.set('race@example.com', { id: 'u9', meta: {} });
    const stale = w.user('race@example.com');
    await Promise.all([sendWelcome(w.deps, HIVES, stale, true), sendWelcome(w.deps, HIVES, stale, true), sendWelcome(w.deps, HIVES, stale, true)]);
    await sendWelcome(w.deps, HIVES, w.user('race@example.com'), true);
    expect(w.inbox.filter(m => m.subject === 'Welcome to HivesDaily')).toHaveLength(1);
  });
  it('the mailer sends the idempotency key, and a 409 (key already used) counts as sent, never as a failure to retry', async () => {
    const calls: RequestInit[] = [];
    let n = 0;
    const fetcher = vi.fn(async (_u: string, init?: RequestInit) => { calls.push(init!); n++; return new Response('{}', { status: n === 1 ? 200 : 409 }); });
    const send = resendMailer('re_test_dummy', 'HivesDaily <hello@hivesdaily.com>', fetcher as unknown as typeof fetch);
    const mail = welcomeMail(HIVES, 'a@b.co', { userId: 'u1' });
    await send(mail);
    await expect(send(mail)).resolves.toBeUndefined();
    expect((calls[0]!.headers as Record<string, string>)['idempotency-key']).toBe('welcome-u1');
  });
  it('checking an address never creates an account: no magic link probe before a password sign up; a converted magic link is a NEW account', async () => {
    const known = new Set(['old@example.com']);
    const admin = {
      generateLink: vi.fn(async (p: { type: string; email: string }) => {
        if (p.type === 'magiclink') return { data: { user: { id: p.email, app_metadata: {} }, properties: { email_otp: '111111', verification_type: known.has(p.email) ? 'magiclink' : 'signup' } }, error: null };
        if (known.has(p.email)) return { data: { user: null }, error: { code: 'email_exists', message: 'A user with this email address has already been registered' } };
        return { data: { user: { id: p.email, app_metadata: {} }, properties: { email_otp: '222222', action_link: 'https://backend.test/verify', verification_type: 'signup' } }, error: null };
      }),
      updateUserById: vi.fn(async () => ({ error: null })),
    };
    const deps = adminEmailDeps(admin as never, async () => {});
    expect((await deps.otp('old@example.com')).created).toBe(false);
    expect((await deps.otp('new@example.com')).created).toBe(true);
    admin.generateLink.mockClear();
    expect(await deps.signupPassword!('old@example.com', 'long-enough-1', 'https://hivesdaily.com')).toBe('taken');
    expect(await deps.signupPassword!('fresh@example.com', 'long-enough-1', 'https://hivesdaily.com')).toMatchObject({ link: 'https://backend.test/verify', userId: 'fresh@example.com' });
    expect(admin.generateLink.mock.calls.map(c => c[0].type)).toEqual(['signup', 'signup']);
  });
  it('French keeps parity: welcome, code lead, logo, Matt and Helping Groups', () => {
    const m = welcomeMail(hivesMail('fr'), 'a@b.co', { code: '222222', userId: 'u2' });
    expect(m.subject).toBe('Bienvenue dans HivesDaily');
    expect(m.text).toContain('Ton code de connexion est ci-dessous.');
    expect(m.html).toContain('hivesdaily-email-logo.png');
    expect(m.text.trim().endsWith('Prends soin de toi,\nMatt\nHelping Groups')).toBe(true);
  });
  it('a confirm link may only return over https or to the HivesDaily phone app', () => {
    expect(safeRedirect('https://hivesdaily.com')).toBe('https://hivesdaily.com/');
    expect(safeRedirect('com.hivesdaily.app://auth-callback')).toBe('com.hivesdaily.app://auth-callback');
    expect(safeRedirect('com.broncdaily.app://auth-callback')).toBeNull();
    expect(safeRedirect('http://evil.test')).toBeNull();
    expect(safeRedirect('javascript:alert(1)')).toBeNull();
  });
  it('the email logo is HivesDaily’s own file, and the server never logs a password', () => {
    expect(statSync('public/hivesdaily-email-logo.png').size).toBeGreaterThan(1000);
    expect(src('src/lib/hives-mail-brand.ts')).toContain("src: 'https://hivesdaily.com/hivesdaily-email-logo.png'");
    expect(src('src/lib/email-code.server.ts')).not.toMatch(/console\.\w+\([^)]*password/);
    expect(src('src/routes/api/public/backup-code.ts')).toContain("emailAction(body, request.headers.get('authorization'))");
  });
});

describe('1b. the welcome route needs a real signed-in token; the password sign up goes through the app’s own server first', () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; vi.doUnmock('@/integrations/supabase/client.server'); vi.unstubAllGlobals(); vi.resetModules(); });
  it('welcome without a token or without a mailer sends nothing; with a token it welcomes that account once', async () => {
    const sent: string[] = [];
    let meta: Record<string, unknown> = {};
    vi.doMock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { auth: {
      getUser: async (t: string) => (t === 'good.jwt.token' ? { data: { user: { id: 'u1', email: 'g@example.com', created_at: new Date().toISOString(), app_metadata: meta } }, error: null } : { data: { user: null }, error: new Error('bad') }),
      admin: { updateUserById: async (_id: string, a: { app_metadata: Record<string, unknown> }) => { meta = a.app_metadata; return { error: null }; }, generateLink: async () => ({ data: null, error: new Error('unused') }) },
    } } }));
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => { sent.push(String(init.body)); return new Response('{}', { status: 200 }); }));
    const { emailAction } = await import('@/lib/email-code.server');
    delete process.env['RESEND_API_KEY'];
    expect(await emailAction({ action: 'welcome' }, 'Bearer good.jwt.token')).toEqual({ status: 200, body: { ok: true, sent: false } });
    process.env['RESEND_API_KEY'] = 're_test_dummy'; process.env['FLEET_EMAIL_FROM'] = 'HivesDaily <hello@hivesdaily.com>';
    expect(await emailAction({ action: 'welcome' }, null)).toEqual({ status: 200, body: { ok: true, sent: false } });
    expect((await emailAction({ action: 'welcome' }, 'Bearer bad.jwt.token'))!.status).toBe(401);
    expect(await emailAction({ action: 'welcome' }, 'Bearer good.jwt.token')).toEqual({ status: 200, body: { ok: true, sent: true } });
    expect(await emailAction({ action: 'welcome' }, 'Bearer good.jwt.token')).toEqual({ status: 200, body: { ok: true, sent: false } });
    expect(sent).toHaveLength(1);
    expect(JSON.parse(sent[0]!).subject).toBe('Welcome to HivesDaily');
    expect(await emailAction({ action: 'password-signup', email: 'a@b.co', password: 'long-enough-1', redirectTo: 'http://evil.test' })).toMatchObject({ status: 400 });
  });
  it('the app’s password sign up asks its own server first, and falls back to the backend only with no mailer', async () => {
    const answer = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })) as unknown as typeof fetch;
    const args = { email: 'a@b.co', password: 'long-enough-1', redirectTo: 'https://hivesdaily.com', lang: 'en' };
    expect(await passwordSignupCall('', args, answer({ ok: true, sent: true }))).toBe('confirm');
    expect(await passwordSignupCall('', args, answer({ ok: false, kind: 'taken' }))).toBe('taken');
    expect(await passwordSignupCall('', args, answer({ ok: false, kind: 'no-mailer' }))).toBe('no-mailer');
    expect(await passwordSignupCall('', args, vi.fn(async () => { throw new Error('offline'); }) as unknown as typeof fetch)).toBe('no-mailer');
    const adapter = src('src/components/aerd/fleet-backup-app.tsx');
    const signUp = adapter.slice(adapter.indexOf('signUp: async'), adapter.indexOf('signIn: async'));
    expect(signUp.indexOf('passwordSignupCall(')).toBeGreaterThan(0);
    expect(signUp.indexOf('supabase.auth.signUp(')).toBeGreaterThan(signUp.indexOf("if (mine === 'confirm' || mine === 'taken') return mine;"));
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
    expect(src('src/components/aerd/fleet-backup-app.tsx')).toContain("const OAUTH: OAuthSetup = { web: ['google'], android: ['google'], ios: ['apple', 'google'] };");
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
