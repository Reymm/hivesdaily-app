/**
 * Fleet backup code screens, identical in all six apps and on both surfaces (website and phone app).
 * Each app gives a FleetBackupApp (its name, language, account helpers); the words, buttons and
 * order come only from strings.ts.
 */
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Camera, Download, KeyRound, Printer, RotateCcw, Merge, Mail } from 'lucide-react';
import { canonicalCode, codeSaved, codeWords, homeSafety, markAskShown, markCodeSaved, markNotNow, newCode, parseCode, storageState, storeCode, storedCode, type CodeLanguage, type StorageState } from './backup-code';
import { backupCodeCall, emailCodeCall, emailCodeOf, parseEmailLink, type BackupCodeAnswer, type EmailLinkType } from './client';
import { countLogs, joinStores, mergeProfiles, unnamedPair, type JoinOptions } from './join';
import { BACKUP_STRINGS, backupText, type BackupStrings } from './strings';
import { isSocialBrowser } from './oauth';

export type FleetBackupApp<S> = {
  key: string;                     // short app key for local storage, e.g. 'hives'
  name: string;                    // shown name, e.g. 'HivesDaily'
  lang: CodeLanguage;              // the screen's one language
  /** The wording column when it differs from lang (N-ERD's French uses vous: 'fr-vous'). The code words still follow lang. */
  textLang?: keyof typeof BACKUP_STRINGS;
  origin: () => Promise<string>;   // '' on the website (same server); the hosted site in the phone apps
  token: () => Promise<string | null>; // the signed-in (automatic) account's access token, creating it if needed
  linked: () => Promise<boolean>;  // an email, Apple or Google sign in is linked
  loggedDays: number;              // days with a log in the active profile (the later ask waits for a few)
  store: S | null;
  parse: (data: unknown) => S;     // the app's own backup schema
  save: (s: S) => void;            // save on this phone
  push: (s: S) => Promise<unknown>; // back up to this account
  join: JoinOptions;
  /** Sign ins that can finish on this device; default both. Apple and Google need the hosting's sign in service, which the phone apps and some sites do not have, so those leave them out. */
  providers?: ('apple' | 'google')[];
  /** Whether automatic backup is on on this device (off only after Delete my account). Signing in turns it back on. */
  backupOn?: boolean;
  /** True when this backend's sign in emails carry a typed code ({{ .Token }} in its templates). Then the code is the
   *  main way in and the link the backup. False (the default): the email carries a link only, so the screen says so
   *  and offers to paste the link instead. */
  emailCode?: boolean;
  /** Phone app (true), website (false), not known yet (null): only for the words "this phone" or "this browser". */
  native?: boolean | null;
  /** Research sharing is on. Kept for callers: it never sends logs anywhere and never changes what the screens say about where logs are. */
  researchShare?: boolean;
  /** This device already backed up to its automatic account (set up before Dec 12): it keeps doing so, quietly. */
  silentBackup?: boolean;
  /** Email and password, next to the email code, in apps that offer it. Leave out and no password field shows anywhere. */
  password?: PasswordDoor;
  /** Signs in with the link from the email, pasted here (its one-time token). */
  verifyEmailLink: (tokenHash: string, type: EmailLinkType) => Promise<void>;
  /** The app's own sign in. Email ('restore') is a real sign in by email (link, and a code where the email carries
   *  one), creating the account if the email is new; Apple and Google sign in the same way. The device's logs are then
   *  joined into that account (finishSignIn), so nothing is lost. Signing in also turns automatic backup on.
   *  'link' (adding an email to the automatic account) is no longer used by the screens: it sends an email change
   *  confirmation, not a sign in. */
  signIn: (how: 'email' | 'apple' | 'google', purpose: 'link' | 'restore', email?: string) => Promise<void>;
  /** The signed-in account's own backup, read after a sign in. */
  readOwnBackup: () => Promise<unknown | null>;
  /** The signed-in account's id (null when signed out). */
  accountId: () => Promise<string | null>;
  /** Trades a one-time sign in from the server (backup code) for a session on this device. */
  enterAccount: (tokenHash: string) => Promise<void>;
  /** Signs in with the code from the sign in email. In the phone apps the emailed link opens the browser, not the app, so the code is how email sign in finishes there. */
  verifyEmailCode: (email: string, code: string, purpose: 'link' | 'restore') => Promise<void>;
};
/**
 * The password door. Each call throws the backend's own error; the screen turns it into plain words (passwordProblem).
 * signUp answers 'confirm' when the address must first type the emailed code, 'signed-in' when it is in at once, and
 * 'taken' when the address already has an account (made by code, Google, Apple or password): nothing is created then.
 * A reset is the emailed code first (resetEnter signs the person in), then setPassword, so a refused password can be
 * tried again without a new email. It works for any account with an email, so a code or Google account gains a password
 * without a second account.
 */
export type PasswordDoor = {
  signUp(email: string, password: string): Promise<'confirm' | 'signed-in' | 'taken'>;
  signIn(email: string, password: string): Promise<void>;
  forgot(email: string): Promise<void>;
  resetEnter(email: string, code: string): Promise<void>;
  setPassword(password: string): Promise<void>;
};
export const PASSWORD_MIN = 8;
/** Which account this device last used, so a device whose account was folded into another one can follow it. */
export const accountKey = (key: string) => `${key}-account`;
async function rememberAccount(app: FleetBackupApp<unknown>) { const id = await app.accountId().catch(() => null); if (id) localStorage.setItem(accountKey(app.key), id); return id; }
export const pendingSignInKey = (key: string) => `${key}-join-after-sign-in`;
export const mergeOfferKey = (key: string) => `${key}-merge-offer`;
const MERGE_EVENT = 'fleet-merge-offer';
/** Fired after a sign in finishes here, so Home and Settings stop asking at once. */
export const SIGNED_IN_EVENT = 'fleet-signed-in';
/** Home tells other cards whether the full sign in ask is showing, so only one ask shows at a time. */
const ASK_EVENT = 'fleet-sign-in-ask';
let askShowing: boolean | null = null;
/** Which tab the password form opens on: Sign up, unless the person pressed Sign in. */
const DOOR_EVENT = 'fleet-start-door';
let startDoor: 'signin' | 'signup' = 'signin';
export function setStartDoor(d: 'signin' | 'signup') { startDoor = d; if (typeof window !== 'undefined') window.dispatchEvent(new Event(DOOR_EVENT)); }
function reportAsk(showing: boolean) { askShowing = showing; window.dispatchEvent(new Event(ASK_EVENT)); }
const profileIds = (store: unknown): string[] => { const p = (store as { profiles?: { id?: unknown }[] } | null)?.profiles; return Array.isArray(p) ? p.map(x => String(x?.id)) : []; };
/** After a join: if this phone had one profile and the join left two with no name, ask (never merge on our own). */
function offerMerge(app: FleetBackupApp<unknown>, before: unknown, after: unknown) {
  const mine = profileIds(before), pair = unnamedPair(after);
  if (mine.length !== 1 || !pair || pair.keep !== mine[0]) return;
  localStorage.setItem(mergeOfferKey(app.key), JSON.stringify(pair));
  window.dispatchEvent(new Event(MERGE_EVENT));
}
const can = (app: FleetBackupApp<unknown>, how: 'apple' | 'google') => (app.providers ?? ['apple', 'google']).includes(how);
/** The wording that names Apple and Google, or the email-and-code wording when either is not offered here. */
const oauthKey = (app: FleetBackupApp<unknown>, k: 'reminderBody' | 'linkBody' | 'askBody' | 'askCodeFallback'): keyof BackupStrings => can(app, 'apple') && can(app, 'google') ? k : `${k}NoOAuth`;
const t = (app: FleetBackupApp<unknown>, k: keyof BackupStrings, v: Record<string, string | number> = {}) => backupText(app.textLang ?? app.lang, k, { app: app.name, ...v });

/** Makes the code once, on this phone, and saves its scrambled copy on the server (retried until it lands). */
export async function ensureBackupCode(app: FleetBackupApp<unknown>): Promise<number[]> {
  let code = storedCode(localStorage, app.key);
  if (!code) { code = newCode(); storeCode(localStorage, app.key, code); localStorage.removeItem(`${app.key}-backup-code-set`); }
  if (!localStorage.getItem(`${app.key}-backup-code-set`)) {
    const token = await app.token().catch(() => null);
    if (token) {
      const r = await backupCodeCall(await app.origin(), token, 'set', canonicalCode(code));
      if (r.ok) localStorage.setItem(`${app.key}-backup-code-set`, '1');
    }
  }
  return code;
}

function saveFile(app: FleetBackupApp<unknown>, words: string) {
  const text = `${t(app, 'codeTitle')} (${app.name})\n\n${words}\n\n${t(app, 'codeBody')}\n`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = `${app.name}-backup-code.txt`; a.click(); URL.revokeObjectURL(a.href);
}
function printCode(app: FleetBackupApp<unknown>, words: string) {
  const w = window.open('', '_blank', 'noopener=no,width=480,height=600');
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(app.name)}</title><body style="font:18px system-ui;padding:32px"><h1>${esc(t(app, 'codeTitle'))}</h1><p style="font-size:26px;font-weight:700;line-height:1.6">${esc(words)}</p><p>${esc(t(app, 'codeBody'))}</p></body>`);
  w.document.close(); w.focus(); w.print();
}

/**
 * The code with its three ways to save it: the quiet fallback under the safety ask, and in Settings.
 * No code exists until someone asks for one here; Settings shows it again afterwards.
 */
export function BackupCodeCard({ app, compact = false, onSaved }: { app: FleetBackupApp<unknown>; compact?: boolean; onSaved?: () => void }) {
  const [code, setCode] = useState<number[] | null>(null);
  const [shown, setShown] = useState(!compact);
  const [has, setHas] = useState(false);
  useEffect(() => { const c = storedCode(localStorage, app.key); setHas(Boolean(c)); if (!compact) void ensureBackupCode(app).then(setCode); }, [app.key, compact]);
  if (compact && !has) return <section className="surface" data-testid="backup-code"><h2 className="text-xl">{t(app, 'codeTitle')}</h2><Button variant="outline" className="mt-4" onClick={() => { setShown(true); setHas(true); void ensureBackupCode(app).then(setCode); }}><KeyRound />{t(app, 'askCodeFallback')}</Button></section>;
  if (compact && has && !code) return <section className="surface" data-testid="backup-code"><h2 className="text-xl">{t(app, 'codeTitle')}</h2><Button variant="outline" className="mt-4" onClick={() => { setShown(true); void ensureBackupCode(app).then(setCode); }}><KeyRound />{t(app, 'codeShowAgain')}</Button></section>;
  if (!code) return null;
  const words = codeWords(code, app.lang).join(' ');
  const saved = () => { markCodeSaved(localStorage, app.key); toast.success(t(app, 'codeSaved')); onSaved?.(); };
  return <section className="surface" data-testid="backup-code">
    <h2 className="text-xl">{t(app, 'codeTitle')}</h2>
    <p className="text-sm mt-3">{t(app, 'codeBody')}</p>
    {shown ? <p className="mt-4 rounded-xl bg-muted p-4 text-lg font-bold tracking-wide break-words" data-testid="backup-code-words">{words}</p>
      : <Button variant="outline" className="mt-4" onClick={() => setShown(true)}><KeyRound />{t(app, 'codeShowAgain')}</Button>}
    {shown && <div className="grid gap-2 mt-4 sm:grid-cols-3">
      <Button onClick={() => { saveFile(app, words); saved(); }}><Download />{t(app, 'codeSaveFile')}</Button>
      <Button variant="outline" onClick={() => { printCode(app, words); saved(); }}><Printer />{t(app, 'codePrint')}</Button>
      <Button variant="outline" onClick={saved}><Camera />{t(app, 'codePhoto')}</Button>
    </div>}
  </section>;
}

/** Re-reads whether a sign in is linked, now and after any sign in finishes on this device. */
export function useLinked(app: FleetBackupApp<unknown>): boolean | null {
  const [linked, setLinked] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    const read = () => void app.linked().catch(() => false).then(l => { if (live) setLinked(l); });
    read(); window.addEventListener(SIGNED_IN_EVENT, read);
    return () => { live = false; window.removeEventListener(SIGNED_IN_EVENT, read); };
  }, [app.key]);
  return linked;
}

/** Which email door was opened: both send the same one-time code (a new email gets its account, a known one opens). */
export type EmailDoor = 'signup' | 'signin' | 'reset';

/** The official multicolour Google "G" (Google sign-in branding guidelines). */
const GOOGLE_G = <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" className="shrink-0">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
</svg>;
/** The Apple logo, in the button's text colour. */
const APPLE_LOGO = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="shrink-0" fill="currentColor">
  <path d="M16.37 12.78c-.03-2.6 2.13-3.86 2.23-3.92-1.22-1.78-3.11-2.02-3.78-2.05-1.6-.16-3.13.95-3.95.95-.82 0-2.07-.93-3.4-.9-1.75.03-3.37 1.02-4.27 2.58-1.82 3.16-.47 7.83 1.31 10.39.87 1.25 1.9 2.66 3.26 2.61 1.31-.05 1.8-.85 3.38-.85 1.58 0 2.02.85 3.4.82 1.41-.02 2.3-1.27 3.16-2.53.99-1.45 1.4-2.86 1.43-2.93-.03-.01-2.74-1.05-2.77-4.17zM13.77 5.16c.72-.88 1.21-2.09 1.08-3.31-1.04.04-2.31.7-3.05 1.57-.67.77-1.26 2.01-1.1 3.2 1.16.09 2.35-.59 3.07-1.46z" />
</svg>;

/**
 * One account screen for the whole fleet (owner decision, Dec 12, the Guava pattern): Continue with Apple and Continue with
 * Google at the top, full width with their logos, only where they can finish on this device; an "or" divider; then the
 * email and one Continue button, which emails a 6-digit code. One word, Continue, for new and returning people alike, so
 * there is no sign up / sign in choice and no password (so no Forgot password). No paragraphs.
 */
function SignInChoices({ app }: { app: FleetBackupApp<unknown>; emailOpen?: boolean; start?: EmailDoor }) {
  const [social, setSocial] = useState(false);
  useEffect(() => { setSocial(isSocialBrowser(window.navigator.userAgent)); }, []);
  const google = can(app, 'google') && !social, apple = can(app, 'apple');
  return <div className="account-choices" data-testid="sign-in-choices">
    {social && can(app, 'google') && <p className="text-sm bg-muted rounded-xl p-4" role="status" data-testid="social-browser-note">{t(app, 'oauthSocialBrowser')}</p>}
    {(google || apple) && <div className="account-providers">
      {apple && <Button type="button" className="account-provider account-apple" data-testid="door-apple" onClick={() => void startSignIn(app, 'apple', 'restore')}>{APPLE_LOGO}<span>{t(app, 'byApple')}</span></Button>}
      {google && <Button type="button" variant="outline" className="account-provider" data-testid="door-google" onClick={() => void startSignIn(app, 'google', 'restore')}>{GOOGLE_G}<span>{t(app, 'byGoogle')}</span></Button>}
      <div className="account-or" aria-hidden="true"><span>{t(app, 'or')}</span></div>
    </div>}
    <EmailOrPassword app={app} />
  </div>;
}

/** The email code first. Where the app offers passwords, one quiet link swaps to the password form and back. */
function EmailOrPassword({ app }: { app: FleetBackupApp<unknown> }) {
  const [pw, setPw] = useState(true);
  if (!app.password) return <EmailCodeForm app={app} door="signin" />;
  const swap = <button type="button" className="text-sm underline text-muted-foreground text-left min-h-11" data-testid="door-swap" onClick={() => setPw(v => !v)}>{t(app, pw ? 'useCode' : 'usePassword')}</button>;
  return pw ? <PasswordForm app={app} door={app.password} swap={swap} /> : <><EmailCodeForm app={app} door="signin" />{swap}</>;
}

/** The backend's answer in plain words: never "no connection" for a wrong password, and never a claim that something changed. */
export function passwordProblem(e: unknown, step: 'signin' | 'signup' | 'forgot' | 'code' | 'set'): keyof BackupStrings {
  const x = (e ?? {}) as { code?: unknown; status?: unknown; message?: unknown; name?: unknown };
  const code = String(x.code ?? ''), msg = String(x.message ?? '');
  if (x.status === 429 || /rate_limit/.test(code) || /rate limit|too many/i.test(msg)) return 'pwTooMany';
  if (emailTaken(e)) return 'pwTaken';
  if (code === 'weak_password' || /weak|at least \d+ char|pwned|known to be/i.test(msg)) return 'pwWeak';
  if (code === 'same_password' || /different from the old/i.test(msg)) return 'pwSame';
  if (code === 'email_not_confirmed' || /not confirmed/i.test(msg)) return 'pwUnconfirmed';
  if (code === 'email_address_invalid' || code === 'validation_failed' || /invalid.*email|email.*invalid/i.test(msg)) return 'pwBadEmail';
  if (step === 'signin' && (code === 'invalid_credentials' || /invalid login|invalid credentials/i.test(msg))) return 'pwWrong';
  if (step === 'code' && (code === 'otp_expired' || /expired|invalid/i.test(msg))) return 'emailCodeWrong';
  if (x.name === 'AuthRetryableFetchError' || /fetch|network/i.test(msg)) return 'errOffline';
  return 'pwFailed';
}

type PwStep = 'signin' | 'signup' | 'confirm' | 'forgot' | 'reset';
/**
 * Email and password: Sign in or Sign up, Forgot password, and the emailed code that finishes a sign up or a reset.
 * Signing in this way joins this device's logs into the account exactly as the email code does (finishSignIn).
 */
function PasswordForm({ app, door, swap }: { app: FleetBackupApp<unknown>; door: PasswordDoor; swap: React.ReactNode }) {
  const [step, setStep] = useState<PwStep>(startDoor);
  useEffect(() => { const on = () => setStep(s => (s === 'signin' || s === 'signup' ? startDoor : s)); window.addEventListener(DOOR_EVENT, on); return () => window.removeEventListener(DOOR_EVENT, on); }, []);
  /** The backend's emails carry a button, not a typed code: the button finishes the sign up or opens the new password page. */
  const linkOnly = app.emailCode !== true;
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [code, setCode] = useState('');
  const [show, setShow] = useState(false);
  const [entered, setEntered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<keyof BackupStrings | null>(null);
  const id = `${app.key}-pw`;
  const go = (next: PwStep) => { setStep(next); setNote(null); setCode(''); setEntered(false); if (next !== 'confirm') setPass(''); };
  async function arm() { await codeForClaim(app); localStorage.setItem(pendingSignInKey(app.key), '1'); }
  async function done(key?: keyof BackupStrings) {
    const r = await finishSignIn(app).catch(() => ({ ok: false as const, message: t(app, 'errOffline') }));
    if (r && !r.ok) toast.error(r.message); else toast.success(key ? t(app, key) : signedInText(app, r));
    window.dispatchEvent(new Event(SIGNED_IN_EVENT));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const to = email.trim();
    if (!to || busy) return;
    if ((step === 'signup' || step === 'reset') && pass.length < PASSWORD_MIN) { setNote('pwShort'); return; }
    setBusy(true); setNote(null);
    const failed = (x: unknown, at: Parameters<typeof passwordProblem>[1]) => { const k = passwordProblem(x, at); setNote(k); if (k === 'pwTaken') { setStep('signin'); setPass(''); } };
    try {
      if (step === 'signin') {
        await arm();
        try { await door.signIn(to, pass); } catch (x) { localStorage.removeItem(pendingSignInKey(app.key)); failed(x, 'signin'); return; }
        await done();
      } else if (step === 'signup') {
        await arm();
        let r: Awaited<ReturnType<PasswordDoor['signUp']>>;
        try { r = await door.signUp(to, pass); } catch (x) { localStorage.removeItem(pendingSignInKey(app.key)); failed(x, 'signup'); return; }
        if (r === 'taken') { localStorage.removeItem(pendingSignInKey(app.key)); setNote('pwTaken'); setStep('signin'); setPass(''); }
        else if (r === 'confirm') setStep('confirm');
        else await done();
      } else if (step === 'confirm') {
        const c = emailCodeOf(code);
        if (!c) { setNote('emailCodeWrong'); return; }
        localStorage.setItem(pendingSignInKey(app.key), '1');
        try { await app.verifyEmailCode(to, c, 'restore'); } catch (x) { failed(x, 'code'); return; }
        await done();
      } else if (step === 'forgot') {
        // The same answer whether or not the address has an account: the backend does not say, and neither do we.
        try { await door.forgot(to); } catch (x) { const k = passwordProblem(x, 'forgot'); if (k === 'pwTooMany' || k === 'pwBadEmail' || k === 'errOffline') { setNote(k); return; } }
        setStep('reset'); setPass(''); setCode(''); setEntered(false);
      } else {
        if (!entered) {
          const c = emailCodeOf(code);
          if (!c) { setNote('emailCodeWrong'); return; }
          await arm();
          try { await door.resetEnter(to, c); setEntered(true); } catch (x) { localStorage.removeItem(pendingSignInKey(app.key)); failed(x, 'code'); return; }
        }
        // The code has signed the person in, so this panel may close. If the new password is refused, say so where it will still be
        // seen (the sign-in panel closes once signed in): nothing claims it was saved.
        try { await door.setPassword(pass); } catch (x) { failed(x, 'set'); toast.error(t(app, 'pwNotSaved')); await done().catch(() => null); return; }
        await done('pwResetDone');
      }
    } catch { setNote('errOffline'); }
    finally { setBusy(false); }
  }
  const emailField = <input className="field" type="email" required autoComplete="email" aria-label={t(app, 'emailLabel')} placeholder={t(app, 'emailLabel')} value={email} onChange={e => setEmail(e.target.value)} readOnly={step === 'confirm' || step === 'reset'} />;
  const fresh = step === 'signup' || step === 'reset';
  const passField = <div className="relative">
    <input id={`${id}-pass`} className="field" style={{ paddingRight: '5rem' }} type={show ? 'text' : 'password'} required minLength={fresh ? PASSWORD_MIN : undefined} autoComplete={fresh ? 'new-password' : 'current-password'} aria-label={t(app, fresh && step === 'reset' ? 'pwNewLabel' : 'pwLabel')} placeholder={t(app, step === 'reset' ? 'pwNewLabel' : 'pwLabel')} value={pass} onChange={e => setPass(e.target.value)} />
    <button type="button" className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 px-3 text-sm font-semibold text-primary" aria-pressed={show} data-testid="pw-show" onClick={() => setShow(v => !v)}>{t(app, show ? 'pwHide' : 'pwShow')}</button>
  </div>;
  const codeField = <input id={`${id}-code`} className="field" inputMode="numeric" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} aria-label={t(app, 'emailCodeLabel')} placeholder={t(app, 'emailCodeLabel')} value={code} onChange={e => setCode(e.target.value)} required />;
  const link = (label: keyof BackupStrings, to: PwStep, testId: string) => <button type="button" className="text-sm underline text-muted-foreground text-left min-h-11" data-testid={testId} onClick={() => go(to)}>{t(app, label)}</button>;
  return <form className="account-email" data-testid={`password-${step}`} onSubmit={e => void submit(e)}>
    {(step === 'signin' || step === 'signup') && <div className="account-tabs" role="tablist">
      {(['signin', 'signup'] as const).map(k => <button key={k} type="button" role="tab" aria-selected={step === k} className={`account-tab${step === k ? ' is-on' : ''}`} data-testid={`pw-tab-${k}`} onClick={() => { if (step !== k) { setStep(k); setNote(null); } }}>{t(app, k === 'signin' ? 'signIn' : 'signUp')}</button>)}
    </div>}
    {step === 'forgot' && <p className="text-sm">{t(app, linkOnly ? 'pwForgotBodyLink' : 'pwForgotBody')}</p>}
    {step === 'confirm' && <p className="text-sm" role="status">{t(app, linkOnly ? 'pwConfirmSentLink' : 'pwConfirmSent', { email: email.trim() })}</p>}
    {step === 'reset' && <p className="text-sm" role="status">{t(app, linkOnly ? 'pwForgotSentLink' : 'pwForgotSent', { email: email.trim() })}</p>}
    {emailField}
    {!linkOnly && (step === 'confirm' || (step === 'reset' && !entered)) && codeField}
    {(step === 'signin' || step === 'signup' || (step === 'reset' && !linkOnly)) && passField}
    {(step === 'signup' || (step === 'reset' && !linkOnly)) && <p className="text-xs text-muted-foreground">{t(app, 'pwRule')}</p>}
    {note && <p className="text-sm font-semibold text-destructive" role="alert" data-testid="pw-note">{t(app, note)}</p>}
    {!(linkOnly && (step === 'confirm' || step === 'reset')) && <Button type="submit" className="account-send" disabled={busy} data-testid="pw-submit">{t(app, step === 'signin' ? 'signIn' : step === 'signup' ? 'signUp' : step === 'confirm' ? 'pwConfirmAction' : step === 'forgot' ? (linkOnly ? 'pwForgotSendLink' : 'pwForgotSend') : 'pwResetAction')}</Button>}
    {step === 'signin' && link('pwForgot', 'forgot', 'pw-forgot')}
    {(step === 'forgot' || step === 'reset' || step === 'confirm') && link('pwBack', 'signin', 'pw-back')}
    {(step === 'signin' || step === 'signup') && swap}
  </form>;
}

/** The one account panel (owner decision, Dec 12: one screen, like real apps). Home, Settings and setup all show it. */
function AccountPanel({ app, title = true, onNotNow }: { app: FleetBackupApp<unknown>; title?: boolean; onNotNow?: () => void }) {
  return <div className="account-panel" data-testid="account-panel">
    {title && <h2 className="text-xl text-center">{t(app, 'reminderTitle')}</h2>}
    <SignInChoices app={app} />
    {onNotNow && <Button type="button" variant="ghost" className="w-full min-h-11" data-testid="account-not-now" onClick={onNotNow}>{t(app, 'askNotNow')}</Button>}
  </div>;
}

/**
 * Home (owner decision, Dec 12: one screen). Nothing blocks the app and nothing pops up: until a sign in is linked, one
 * small card says the logs are on this device only, and its Sign in button opens the same account panel in place.
 */
export function HomeSafety({ app }: { app: FleetBackupApp<unknown> }) {
  const linked = useLinked(app);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (linked !== null) reportAsk(linked === false && open); }, [linked, open]);
  useEffect(() => () => { askShowing = null; window.dispatchEvent(new Event(ASK_EVENT)); }, []);
  if (linked === null || linked) return null;
  if (!open) return <section className="account-strip mt-3" data-testid="safety-reminder">
    <p>{t(app, 'signCardBody')}</p>
    <Button variant="outline" size="sm" onClick={() => setOpen(true)}>{t(app, 'signOpen')}</Button>
  </section>;
  return <section className="surface mt-3" data-testid="safety-ask"><AccountPanel app={app} onNotNow={() => { markNotNow(localStorage, app.key); setOpen(false); }} /></section>;
}

/** Settings: the same account panel, until a sign in is linked. */
export function SignInSettings({ app }: { app: FleetBackupApp<unknown> }) {
  const linked = useLinked(app);
  if (linked !== false) return null;
  return <section className="surface" data-testid="sign-in-settings"><AccountPanel app={app} /></section>;
}

/** Wrap another Home ask (research) in this: it waits while the full sign in ask is showing, so two asks with two
 *  "Not now" buttons never sit together. If Home has no sign in card it shows after a moment. */
export function OneAskAtATime({ children }: { children: React.ReactNode }) {
  const [showing, setShowing] = useState<boolean | null>(askShowing);
  useEffect(() => {
    const on = () => setShowing(askShowing); on(); window.addEventListener(ASK_EVENT, on);
    const fallback = setTimeout(() => setShowing(v => v ?? false), 2000);
    return () => { window.removeEventListener(ASK_EVENT, on); clearTimeout(fallback); };
  }, []);
  return showing === false ? <>{children}</> : null;
}

/** Settings, folded away: the backup code, and typing one in. A quiet extra; email sign in is the front door. */
export function BackupCodeExtra({ app }: { app: FleetBackupApp<unknown> }) {
  const [entering, setEntering] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const r = await restoreByCode(app, typed).catch(() => ({ ok: false as const, message: t(app, 'errOffline') }));
    setBusy(false);
    if (!r.ok) { toast.error(r.message); return; }
    toast.success(r.mode === 'joined' ? t(app, 'joinDone', { added: r.added, same: r.same }) : t(app, 'restoreDone'));
    setEntering(false); setTyped('');
  }
  return <details className="surface" data-testid="backup-code-extra">
    <summary className="cursor-pointer text-sm underline text-muted-foreground min-h-11 flex items-center">{t(app, 'restoreByCode')}</summary>
    {!entering ? <Button variant="outline" className="mt-4" onClick={() => setEntering(true)}><RotateCcw />{t(app, 'restoreByCode')}</Button>
      : <form onSubmit={go} className="stack mt-4">
        <label className="text-sm font-bold" htmlFor={`${app.key}-code`}>{t(app, 'restoreCodeLabel')}</label>
        <textarea id={`${app.key}-code`} className="field min-h-24" autoComplete="off" autoCapitalize="none" spellCheck={false} value={typed} onChange={e => setTyped(e.target.value)} required />
        <Button type="submit" disabled={busy}>{t(app, 'restoreTitle')}</Button>
      </form>}
  </details>;
}
/** First design name, kept so app adapters need not change twice. */
export const BackupReminder = HomeSafety;

export type RestoreOutcome = { ok: true; mode: 'restored' | 'joined'; added: number; same: number } | { ok: false; message: string };

/**
 * Restore (this phone has no logs) or join (it has some) the logs behind a typed code.
 * Order keeps both piles safe: look, join on the phone, save and back up, and only then move the
 * old account here. If anything fails before the last step, nothing anywhere has changed.
 */
export async function restoreByCode<S>(app: FleetBackupApp<S>, typed: string, call = backupCodeCall): Promise<RestoreOutcome> {
  const code = parseCode(typed);
  if (!code) return { ok: false, message: t(app as FleetBackupApp<unknown>, 'restoreBadCode') };
  const token = await app.token();
  if (!token) return { ok: false, message: t(app as FleetBackupApp<unknown>, 'errOffline') };
  const origin = await app.origin();
  const peek: BackupCodeAnswer = await call(origin, token, 'peek', canonicalCode(code));
  if (!peek.ok) return { ok: false, message: t(app as FleetBackupApp<unknown>, peek.kind === 'too-many-tries' ? 'errTooMany' : peek.kind === 'offline' || peek.kind === 'server' ? 'errOffline' : 'restoreBadCode') };
  if (!peek.backup) return { ok: false, message: t(app as FleetBackupApp<unknown>, 'restoreBadCode') };
  const theirs = app.parse(peek.backup.data);
  let next: S, mode: 'restored' | 'joined', added = 0, same = 0;
  // No logs on this device yet (a fresh setup): restore the account's logs as they are.
  if (!app.store || countLogs(app.store) === 0) { next = theirs; mode = 'restored'; }
  else {
    const j = joinStores(app.store, theirs, app.join);
    if (!j.ok) {
      const days = [...new Set(j.conflicts.map(c => c.date).filter(Boolean))].join(', ');
      return { ok: false, message: j.reason === 'too-many-profiles' ? t(app as FleetBackupApp<unknown>, 'joinTooMany') : t(app as FleetBackupApp<unknown>, 'joinConflict', { days: days || '—' }) };
    }
    next = app.parse(j.store); mode = 'joined'; added = j.stats.fromOther; same = j.stats.alreadyHere;
  }
  // Keep the joined logs on this device first, then open the code's account here, then back them up into it.
  const before = app.store;
  app.save(next);
  if (mode === 'joined') offerMerge(app as FleetBackupApp<unknown>, before, next);
  const enter = await call(origin, token, 'enter', canonicalCode(code));
  if (!enter.ok) return { ok: false, message: t(app as FleetBackupApp<unknown>, enter.kind === 'too-many-tries' ? 'errTooMany' : enter.kind === 'no-match' || enter.kind === 'bad-code' ? 'restoreBadCode' : 'errOffline') };
  if (!enter.same && enter.token) await app.enterAccount(enter.token);
  await rememberAccount(app as FleetBackupApp<unknown>);
  storeCode(localStorage, app.key, code); markCodeSaved(localStorage, app.key);
  localStorage.setItem(`${app.key}-backup-code-set`, '1');
  await app.push(next);
  return { ok: true, mode, added, same };
}

/** Setup and Settings: Restore my logs, and I already have logs on another device. */
export function RestoreLogs({ app, join = false }: { app: FleetBackupApp<unknown>; join?: boolean; onDone?: () => void }) {
  return <section className="surface" data-testid={join ? 'join-logs' : 'restore-logs'}>
    <h2 className="text-xl">{t(app, join ? 'joinTitle' : 'restoreTitle')}</h2>
    <p className="text-sm mt-3">{t(app, join ? 'joinBody' : 'restoreBody')}</p>
    <SignInChoices app={app} />
    <MergeProfilesAsk app={app} />
  </section>;
}

/** First design name for the Settings sign in; now the one sign in card. */
export const LinkSignIn = SignInSettings;

/** Starts a sign in, remembering to join this phone's logs into the account when it comes back. */
export async function startSignIn(app: FleetBackupApp<unknown>, how: 'email' | 'apple' | 'google', purpose: 'link' | 'restore', email?: string) {
  if (how === 'google' && isSocialBrowser(window.navigator.userAgent)) { toast.error(t(app, 'oauthSocialBrowser')); return; }
  if (how !== 'email' || purpose === 'restore') {
    // Apple, Google and email restore sign in to that account; they do not link onto this one (that needs manual
    // identity linking, which Lovable Cloud does not offer). So an automatic account gets a backup code first:
    // after the sign in, finishSignIn claims it, which moves its research consent and deletes it with its old copy.
    await codeForClaim(app);
    localStorage.setItem(pendingSignInKey(app.key), '1');
  }
  try { await app.signIn(how, purpose, email); if (how === 'email') toast.success(t(app, 'emailSent')); }
  catch { localStorage.removeItem(pendingSignInKey(app.key)); toast.error(t(app, 'errOffline')); }
}

/**
 * A device that already has an automatic account (set up before Dec 12, or with a backup code) gets a quiet backup code
 * before signing in, so finishSignIn can claim that account (moving its research consent) and delete it with its old
 * copy. A new device has no automatic account, and nothing is made for it.
 */
async function codeForClaim(app: FleetBackupApp<unknown>) {
  if (await app.linked().catch(() => true)) return;
  if (!(await app.accountId().catch(() => null))) return;
  await ensureBackupCode(app).catch(() => null);
}

/** True when the email already has an account (it signed in on another device). */
export function emailTaken(e: unknown): boolean {
  const x = (e ?? {}) as { code?: unknown; status?: unknown; message?: unknown };
  return x.code === 'email_exists' || x.code === 'user_already_exists' || /already (been )?registered|already exists|already in use/i.test(String(x.message ?? ''));
}

/**
 * One email front door (fixed 12 Dec after the live test): every email is a real sign in by email, never an email
 * change on the automatic account (that sent "Confirm your email change" and never signed anyone in). A new email
 * creates its account; a known one opens it. Either way this device's logs are joined into the account when the sign
 * in finishes (finishSignIn): the same logs are not doubled, and a day logged two different ways joins nothing.
 */
export async function sendEmailSignIn(app: FleetBackupApp<unknown>, email: string): Promise<'restore'> {
  await codeForClaim(app);
  localStorage.setItem(pendingSignInKey(app.key), '1');
  try { await app.signIn('email', 'restore', email); return 'restore'; }
  catch (e) { localStorage.removeItem(pendingSignInKey(app.key)); throw e; }
}

/**
 * The email door (Sign up, Sign in, Forgot password): the app's own code email first (email-code.ts on the server). Where
 * that is not set up yet, the backend's own sign-in email instead: a code where its template has one, else the link,
 * which can also be pasted here. Either way the logs on this device are joined into the account (finishSignIn).
 */
function EmailCodeForm({ app, door }: { app: FleetBackupApp<unknown>; door: EmailDoor }) {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [codeFirst, setCodeFirst] = useState(app.emailCode === true);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const id = `${app.key}-${door}`;
  if (sentTo) return <form className="stack" data-testid="email-code" onSubmit={async e => {
    e.preventDefault();
    const code = emailCodeOf(typed), link = code ? null : parseEmailLink(typed);
    if (!code && !link) { toast.error(t(app, codeFirst ? 'emailCodeWrong' : 'linkWrong')); return; }
    setBusy(true);
    try {
      localStorage.setItem(pendingSignInKey(app.key), '1');
      if (code) await app.verifyEmailCode(sentTo, code, 'restore'); else await app.verifyEmailLink(link!.tokenHash, link!.type);
      setSentTo(''); setTyped(''); setPasteOpen(false);
      const r = await finishSignIn(app);
      if (r && !r.ok) toast.error(r.message);
      else toast.success(signedInText(app, r));
      window.dispatchEvent(new Event(SIGNED_IN_EVENT));
    } catch { toast.error(t(app, code ? 'emailCodeWrong' : 'linkWrong')); }
    setBusy(false);
  }}>
    <p className="text-sm" role="status">{t(app, codeFirst ? 'sentCode' : 'sentLink', { email: sentTo })}</p>
    {codeFirst || pasteOpen ? <>
      {!codeFirst && <p className="text-xs text-muted-foreground">{t(app, 'pasteHelp')}</p>}
      <label className="text-sm font-bold" htmlFor={`${id}-email-code`}>{t(app, codeFirst ? 'emailCodeLabel' : 'pasteLabel')}</label>
      <input id={`${id}-email-code`} className="field" inputMode={codeFirst ? 'numeric' : 'url'} autoComplete={codeFirst ? 'one-time-code' : 'off'} autoCapitalize="none" spellCheck={false} value={typed} onChange={e => setTyped(e.target.value)} required />
      <Button type="submit" disabled={busy}><Mail />{t(app, codeFirst ? 'emailCodeAction' : 'signOpen')}</Button>
    </> : <button type="button" className="text-sm underline text-muted-foreground text-left min-h-11" onClick={() => setPasteOpen(true)}>{t(app, 'pasteToggle')}</button>}
    <button type="button" className="text-sm underline text-muted-foreground text-left min-h-11" onClick={() => { setSentTo(''); setTyped(''); setPasteOpen(false); }}>{t(app, 'sendAgain')}</button>
  </form>;
  return <form className="account-email" data-testid={`email-door-${door}`} onSubmit={async e => {
    e.preventDefault(); const to = email.trim(); if (!to) return; setBusy(true);
    try { setCodeFirst(await sendEmailDoor(app, to, door)); setSentTo(to); }
    catch (x) { toast.error(x instanceof Error && x.message && x.name === 'EmailDoorError' ? x.message : t(app, 'errOffline')); }
    setBusy(false);
  }}>
    <input className="field" type="email" required autoComplete="email" aria-label={t(app, 'emailLabel')} placeholder={t(app, 'emailLabel')} value={email} onChange={e => setEmail(e.target.value)} />
    <Button type="submit" className="account-send" disabled={busy}>{t(app, 'sendCode')}</Button>
  </form>;
}

/**
 * Sends the sign-in email for any of the three doors. True when the email carries a typed code (the app's own email, or a
 * backend template with one), false when it carries a link only.
 */
export async function sendEmailDoor(app: FleetBackupApp<unknown>, email: string, door: EmailDoor, call = emailCodeCall): Promise<boolean> {
  await codeForClaim(app);
  localStorage.setItem(pendingSignInKey(app.key), '1');
  const r = await call(await app.origin().catch(() => ''), { action: 'email-code', email, mode: door, lang: String(app.textLang ?? app.lang) });
  if (r.ok) return true;
  if (r.kind === 'bad-email' || r.kind === 'too-many') {
    localStorage.removeItem(pendingSignInKey(app.key));
    throw Object.assign(new Error(r.message), { name: 'EmailDoorError' });
  }
  // The app's own email is not set up here yet: the backend's own sign-in email.
  try { await app.signIn('email', 'restore', email); } catch (e) { localStorage.removeItem(pendingSignInKey(app.key)); throw e; }
  return app.emailCode === true;
}

/**
 * The last setup screen (owner decision, Dec 12: simplify): keep your logs safe on any device. Email first (a typed
 * code where the email has one, else the link), Apple and Google only where they can finish here, and Not now always.
 * Not now, or closing it, shows the small card on Home; signing in closes it.
 */
export function KeepSafe({ app, onDone }: { app: FleetBackupApp<unknown>; onDone: () => void }) {
  const linked = useLinked(app);
  const signed = useRef(false);
  useEffect(() => { markAskShown(localStorage, app.key); return () => { if (!signed.current) markNotNow(localStorage, app.key); }; }, [app.key]);
  useEffect(() => { if (linked) { signed.current = true; onDone(); } }, [linked]);
  return <div data-testid="keep-safe"><AccountPanel app={app} title={false} onNotNow={onDone} /></div>;
}
export const keepSafeTitle = (app: FleetBackupApp<unknown>) => t(app, 'setupTitle');

/** Where this device's logs live, for the footer and Settings. Null until known. */
export function useStorageState(app: FleetBackupApp<unknown>): StorageState | null {
  const linked = useLinked(app);
  if (linked === null) return null;
  return storageState({ linked, codeSaved: typeof localStorage === 'undefined' ? false : codeSaved(localStorage, app.key), researchShare: Boolean(app.researchShare), silentBackup: Boolean(app.silentBackup) });
}
/** The footer line: "Saved on this phone only" (or "in this browser") until a sign in, then "Backed up to your account". */
export function StorageLine({ app }: { app: FleetBackupApp<unknown> }) {
  const s = useStorageState(app);
  const k: keyof BackupStrings = s === 'account' ? 'storeAccount' : s === 'code' || s === 'unsigned' ? 'storePrivate'
    : s === 'device' && app.native === true ? 'storePhone' : s === 'device' && app.native === false ? 'storeWeb' : 'storePrivate';
  return <span data-testid="storage-line">{t(app, k)}</span>;
}
/** Settings, under the backup heading, before a sign in: plain words, no backup claim. */
export function StorageNote({ app }: { app: FleetBackupApp<unknown> }) {
  const s = useStorageState(app);
  if (s === null || s === 'account') return null;
  return <p className="text-sm bg-muted rounded-xl p-4" role="status" data-testid="storage-note">{t(app, s === 'code' || s === 'unsigned' ? 'signCardBody' : 'noteLocal')}</p>;
}

/**
 * Runs once when the app opens after a sign in (email link, Apple or Google): the account's own backup
 * and this phone's logs are joined (or restored, if the phone has none), saved and backed up; then the
 * phone's old automatic account, if it had a backup code, is moved into this one. A join that cannot be
 * sure changes nothing and says why.
 */
export async function finishSignIn<S>(app: FleetBackupApp<S>, call = backupCodeCall): Promise<RestoreOutcome | null> {
  if (!localStorage.getItem(pendingSignInKey(app.key)) || !(await app.linked())) return null;
  localStorage.removeItem(pendingSignInKey(app.key));
  const raw = await app.readOwnBackup();
  const theirs = raw ? app.parse(raw) : null;
  let next: S | null = app.store, mode: 'restored' | 'joined' = 'joined', added = 0, same = 0;
  if (theirs && (!app.store || countLogs(app.store) === 0)) { next = theirs; mode = 'restored'; }
  else if (theirs && app.store) {
    const j = joinStores(app.store, theirs, app.join);
    if (!j.ok) {
      const days = [...new Set(j.conflicts.map(c => c.date).filter(Boolean))].join(', ');
      return { ok: false, message: j.reason === 'too-many-profiles' ? t(app as FleetBackupApp<unknown>, 'joinTooMany') : t(app as FleetBackupApp<unknown>, 'joinConflict', { days: days || '—' }) };
    }
    next = app.parse(j.store); added = j.stats.fromOther; same = j.stats.alreadyHere;
  }
  if (next) { const before = app.store; app.save(next); if (mode === 'joined') offerMerge(app as FleetBackupApp<unknown>, before, next); await app.push(next); }
  const code = storedCode(localStorage, app.key);
  const token = await app.token();
  if (code && token) {
    const origin = await app.origin();
    await call(origin, token, 'claim', canonicalCode(code));
    const set = await call(origin, token, 'set', canonicalCode(code));
    localStorage.setItem(`${app.key}-backup-code-set`, set.ok ? '1' : '');
  }
  await rememberAccount(app as FleetBackupApp<unknown>);
  // The welcome email, once per new account (the server decides; nothing happens where the mailer is not set up).
  if (token) void emailCodeCall(await app.origin().catch(() => ''), { action: 'welcome', lang: String((app as FleetBackupApp<unknown>).textLang ?? app.lang) }, token).catch(() => null);
  return { ok: true, mode, added, same };
}

/**
 * When another device signs this account in to Apple, Google or email, the account it had is folded into
 * that one, and the backup code moves with it. A device that entered by code then finds itself on a new
 * empty account; with the code it still holds, it opens the account the code now belongs to, and its logs
 * join there on the next backup. Nothing happens on a device that signed in on purpose.
 */
export async function followAccount<S>(app: FleetBackupApp<S>, call = backupCodeCall): Promise<boolean> {
  const before = localStorage.getItem(accountKey(app.key));
  const now = await app.accountId().catch(() => null);
  if (!now) return false;
  localStorage.setItem(accountKey(app.key), now);
  const code = storedCode(localStorage, app.key);
  if (!before || before === now || !code || await app.linked()) return false;
  const token = await app.token();
  if (!token) return false;
  const r = await call(await app.origin(), token, 'enter', canonicalCode(code));
  if (!r.ok || r.same || !r.token) return false;
  await app.enterAccount(r.token);
  await rememberAccount(app as FleetBackupApp<unknown>);
  if (app.store) await app.push(app.store);
  return true;
}

/** What to say after a sign in: logs came back, logs joined, or simply signed in. */
function signedInText(app: FleetBackupApp<unknown>, r: RestoreOutcome | null): string {
  if (r && r.ok && r.mode === 'restored') return t(app, 'restoreDone');
  if (r && r.ok && r.added > 0) return t(app, 'joinDone', { added: r.added, same: r.same });
  return t(app, 'signDone');
}

/**
 * Mount once (Home): finishes a sign in that just came back, and tells the person what happened. The sign in link
 * can open in another tab or browser; a device that finds itself on a different signed-in account than it last used
 * (or a fresh browser with no logs) joins that account the same way.
 */
/** A phone app's Google or Apple sign in just came back into the app (oauth.ts): join the logs and say what happened. */
export async function completeSignIn(app: FleetBackupApp<unknown>, ok: boolean): Promise<void> {
  if (!ok) { localStorage.removeItem(pendingSignInKey(app.key)); toast.error(t(app, 'oauthFailed')); return; }
  const r = await finishSignIn(app).catch(() => ({ ok: false as const, message: t(app, 'errOffline') }));
  if (r && !r.ok) toast.error(r.message); else toast.success(signedInText(app, r));
  window.dispatchEvent(new Event(SIGNED_IN_EVENT));
}

export function FinishSignIn({ app }: { app: FleetBackupApp<unknown> }) {
  useEffect(() => {
    const before = localStorage.getItem(accountKey(app.key));
    void followAccount(app).catch(() => false).then(async () => {
      if (!localStorage.getItem(pendingSignInKey(app.key)) && await app.linked().catch(() => false)) {
        const now = await app.accountId().catch(() => null);
        const fresh = !before && (!app.store || countLogs(app.store) === 0);
        if (now && ((before && before !== now) || fresh)) localStorage.setItem(pendingSignInKey(app.key), '1');
      }
      return finishSignIn(app);
    }).then(r => {
      if (!r) return;
      if (!r.ok) toast.error(r.message);
      else toast.success(signedInText(app, r));
      window.dispatchEvent(new Event(SIGNED_IN_EVENT));
    }).catch(() => toast.error(t(app, 'errOffline')));
  }, [app.key]);
  return <MergeProfilesAsk app={app} />;
}

/**
 * "These two profiles are both yours; merge them?" Shown only after a join left this phone's profile and the
 * joined one, both with no name. Nothing changes until the person says yes; a clash merges nothing.
 */
export function MergeProfilesAsk({ app }: { app: FleetBackupApp<unknown> }) {
  const read = () => { try { return JSON.parse(localStorage.getItem(mergeOfferKey(app.key)) ?? 'null') as { keep: string; drop: string } | null; } catch { return null; } };
  const [offer, setOffer] = useState<{ keep: string; drop: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { const on = () => setOffer(read()); on(); window.addEventListener(MERGE_EVENT, on); return () => window.removeEventListener(MERGE_EVENT, on); }, [app.key]);
  const pair = unnamedPair(app.store);
  if (!offer || !pair || pair.keep !== offer.keep || pair.drop !== offer.drop) return null;
  const done = () => { localStorage.removeItem(mergeOfferKey(app.key)); window.dispatchEvent(new Event(MERGE_EVENT)); };
  async function yes() {
    setBusy(true);
    const r = mergeProfiles(app.store, offer!.keep, offer!.drop, app.join);
    if (!r.ok) {
      const days = [...new Set(r.conflicts.map(c => c.date).filter(Boolean))].join(', ');
      toast.error(t(app, 'mergeConflict', { days: days || '—' }));
    } else {
      const next = app.parse(r.store); app.save(next);
      await app.push(next).catch(() => undefined);
      toast.success(t(app, 'mergeDone'));
    }
    setBusy(false); done();
  }
  return <section className="surface mt-4" data-testid="merge-profiles" role="group" aria-label={t(app, 'mergeTitle')}>
    <h2 className="text-xl">{t(app, 'mergeTitle')}</h2>
    <p className="text-sm mt-3">{t(app, 'mergeBody')}</p>
    <div className="grid gap-2 mt-4">
      <Button onClick={() => void yes()} disabled={busy}><Merge />{t(app, 'mergeYes')}</Button>
      <Button variant="outline" onClick={done} disabled={busy}>{t(app, 'mergeNo')}</Button>
    </div>
  </section>;
}
