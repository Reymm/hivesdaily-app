/**
 * Fleet backup code screens, identical in all six apps and on both surfaces (website and phone app).
 * Each app gives a FleetBackupApp (its name, language, account helpers); the words, buttons and
 * order come only from strings.ts.
 */
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Camera, Download, KeyRound, Printer, RotateCcw, Merge, Mail } from 'lucide-react';
import { canonicalCode, codeWords, homeSafety, markAskShown, markCodeSaved, newCode, parseCode, storeCode, storedCode, type CodeLanguage } from './backup-code';
import { backupCodeCall, type BackupCodeAnswer } from './client';
import { countLogs, joinStores, mergeProfiles, unnamedPair, type JoinOptions } from './join';
import { BACKUP_STRINGS, backupText, type BackupStrings } from './strings';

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
  /** The app's own sign in. 'link' keeps this phone's account (email is added to it); 'restore' signs in to the
   *  account that has the logs. Apple and Google always sign in to that account, and the phone's logs are then
   *  joined into it (finishSignIn), so linking never loses anything. */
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
/** Which account this device last used, so a device whose account was folded into another one can follow it. */
export const accountKey = (key: string) => `${key}-account`;
async function rememberAccount(app: FleetBackupApp<unknown>) { const id = await app.accountId().catch(() => null); if (id) localStorage.setItem(accountKey(app.key), id); return id; }
export const pendingSignInKey = (key: string) => `${key}-join-after-sign-in`;
export const mergeOfferKey = (key: string) => `${key}-merge-offer`;
const MERGE_EVENT = 'fleet-merge-offer';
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
    <p className="text-xs text-muted-foreground mt-3">{t(app, 'keychainNote')}</p>
  </section>;
}

/**
 * Home: nothing at first. After a few logged days, one calm "Keep your logs safe" screen, once:
 * Apple or Google first, email next, the backup code underneath as the quiet fallback. After that,
 * a gentle reminder with the same choices, until a sign in is linked or the code is saved.
 */
export function HomeSafety({ app }: { app: FleetBackupApp<unknown> }) {
  const [state, setState] = useState<'none' | 'ask' | 'reminder'>('none');
  const [code, setCode] = useState(false);
  useEffect(() => {
    let live = true;
    void app.linked().catch(() => false).then(l => { if (!live) return; const s = homeSafety(localStorage, app.key, l, app.loggedDays); setState(s); if (s === 'ask') markAskShown(localStorage, app.key); });
    return () => { live = false; };
  }, [app.key, app.loggedDays]);
  if (state === 'none') return null;
  const first = state === 'ask';
  return <section className="surface mt-3" data-testid={first ? 'safety-ask' : 'safety-reminder'}>
    <h2 className={first ? 'text-2xl' : 'text-lg'}>{t(app, 'reminderTitle')}</h2>
    <p className="text-sm mt-3">{t(app, oauthKey(app, first ? 'askBody' : 'reminderBody'))}</p>
    {(can(app, 'apple') || can(app, 'google')) && <div className="grid gap-2 mt-4 sm:grid-cols-2">
      {can(app, 'apple') && <Button onClick={() => void startSignIn(app, 'apple', 'link')}>{t(app, 'askApple')}</Button>}
      {can(app, 'google') && <Button onClick={() => void startSignIn(app, 'google', 'link')}>{t(app, 'askGoogle')}</Button>}
    </div>}
    <div className="mt-2"><EmailButton app={app} label={t(app, 'askEmail')} purpose="link" /></div>
    {!code ? <button type="button" className="text-sm underline text-muted-foreground mt-4" onClick={() => setCode(true)}>{t(app, oauthKey(app, 'askCodeFallback'))}</button>
      : <div className="mt-4"><BackupCodeCard app={app} onSaved={() => setState('none')} /></div>}
    {first && <button type="button" className="block text-sm text-muted-foreground mt-3" onClick={() => setState('none')}>{t(app, 'askNotNow')}</button>}
  </section>;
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
export function RestoreLogs({ app, join = false, onDone }: { app: FleetBackupApp<unknown>; join?: boolean; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const r = await restoreByCode(app, typed).catch(() => ({ ok: false as const, message: t(app, 'errOffline') }));
    setBusy(false);
    if (!r.ok) { toast.error(r.message); return; }
    toast.success(r.mode === 'joined' ? t(app, 'joinDone', { added: r.added, same: r.same }) : t(app, 'restoreDone'));
    setOpen(false); onDone?.();
  }
  return <section className="surface" data-testid={join ? 'join-logs' : 'restore-logs'}>
    <h2 className="text-xl">{t(app, join ? 'joinTitle' : 'restoreTitle')}</h2>
    <p className="text-sm mt-3">{t(app, join ? 'joinBody' : 'restoreBody')}</p>
    {!open ? <div className="grid gap-2 mt-4">
      <Button onClick={() => setOpen(true)}>{join ? <Merge /> : <RotateCcw />}{t(app, 'restoreByCode')}</Button>
      <EmailButton app={app} label={t(app, 'restoreByEmail')} purpose="restore" />
      {can(app, 'apple') && <Button variant="outline" onClick={() => void startSignIn(app, 'apple', 'restore')}>{t(app, 'restoreByApple')}</Button>}
      {can(app, 'google') && <Button variant="outline" onClick={() => void startSignIn(app, 'google', 'restore')}>{t(app, 'restoreByGoogle')}</Button>}
    </div> : <form onSubmit={go} className="stack mt-4">
      <label className="text-sm font-bold" htmlFor={`${app.key}-code`}>{t(app, 'restoreCodeLabel')}</label>
      <textarea id={`${app.key}-code`} className="field min-h-24" autoComplete="off" autoCapitalize="none" spellCheck={false} value={typed} onChange={e => setTyped(e.target.value)} required />
      <Button type="submit" disabled={busy}>{t(app, join ? 'joinAction' : 'restoreTitle')}</Button>
    </form>}
    <MergeProfilesAsk app={app} />
  </section>;
}

/** Settings: Link a sign in, one tap each. */
export function LinkSignIn({ app }: { app: FleetBackupApp<unknown> }) {
  return <section className="surface" data-testid="link-sign-in">
    <h2 className="text-xl">{t(app, 'linkTitle')}</h2>
    <p className="text-sm mt-3">{t(app, oauthKey(app, 'linkBody'))}</p>
    <div className="grid gap-2 mt-4 sm:grid-cols-3">
      <EmailButton app={app} label={t(app, 'linkEmail')} purpose="link" />
      {can(app, 'apple') && <Button variant="outline" onClick={() => void startSignIn(app, 'apple', 'link')}>{t(app, 'linkApple')}</Button>}
      {can(app, 'google') && <Button variant="outline" onClick={() => void startSignIn(app, 'google', 'link')}>{t(app, 'linkGoogle')}</Button>}
    </div>
  </section>;
}

/** Starts a sign in, remembering to join this phone's logs into the account when it comes back. */
export async function startSignIn(app: FleetBackupApp<unknown>, how: 'email' | 'apple' | 'google', purpose: 'link' | 'restore', email?: string) {
  if (how !== 'email' || purpose === 'restore') {
    // Apple, Google and email restore sign in to that account; they do not link onto this one (that needs manual
    // identity linking, which Lovable Cloud does not offer). So an automatic account gets a backup code first:
    // after the sign in, finishSignIn claims it, which moves its research consent and deletes it with its old copy.
    if (!(await app.linked().catch(() => true))) await ensureBackupCode(app).catch(() => null);
    localStorage.setItem(pendingSignInKey(app.key), '1');
  }
  try { await app.signIn(how, purpose, email); if (how === 'email') toast.success(t(app, 'emailSent')); }
  catch { localStorage.removeItem(pendingSignInKey(app.key)); toast.error(t(app, 'errOffline')); }
}

function EmailButton({ app, label, purpose }: { app: FleetBackupApp<unknown>; label: string; purpose: 'link' | 'restore' }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  if (sentTo) return <form className="stack" data-testid="email-code" onSubmit={async e => {
    e.preventDefault(); setBusy(true);
    try {
      await app.verifyEmailCode(sentTo, code.trim(), purpose);
      if (purpose === 'restore') localStorage.setItem(pendingSignInKey(app.key), '1');
      setSentTo(''); setCode('');
      const r = await finishSignIn(app);
      if (r && !r.ok) toast.error(r.message);
      else if (r) toast.success(r.mode === 'restored' ? t(app, 'restoreDone') : t(app, 'joinDone', { added: r.added, same: r.same }));
    } catch { toast.error(t(app, 'emailCodeWrong')); }
    setBusy(false);
  }}>
    <p className="text-sm">{t(app, 'emailSent')}</p>
    <label className="text-sm font-bold" htmlFor={`${app.key}-${purpose}-email-code`}>{t(app, 'emailCodeLabel')}</label>
    <input id={`${app.key}-${purpose}-email-code`} className="field" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value)} required />
    <Button type="submit" disabled={busy}><Mail />{t(app, 'emailCodeAction')}</Button>
  </form>;
  if (!open) return <Button variant="outline" onClick={() => setOpen(true)}><Mail />{label}</Button>;
  return <form className="stack" onSubmit={e => { e.preventDefault(); const to = email.trim(); void startSignIn(app, 'email', purpose, to).then(() => setSentTo(to)); setOpen(false); }}>
    <input className="field" type="email" required autoComplete="email" aria-label={t(app, 'emailLabel')} placeholder={t(app, 'emailLabel')} value={email} onChange={e => setEmail(e.target.value)} />
    <Button type="submit"><Mail />{label}</Button>
  </form>;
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

/** Mount once (Home): finishes a sign in that just came back, and tells the person what happened. */
export function FinishSignIn({ app }: { app: FleetBackupApp<unknown> }) {
  useEffect(() => {
    void followAccount(app).catch(() => false).then(() => finishSignIn(app)).then(r => {
      if (!r) return;
      if (!r.ok) toast.error(r.message);
      else toast.success(r.mode === 'restored' ? t(app, 'restoreDone') : t(app, 'joinDone', { added: r.added, same: r.same }));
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
