/**
 * HivesDaily's adapter for the fleet sign in and sync screens (src/lib/fleet-backup, shared word for word
 * with every app in the fleet). Same screens and the same account on the website and in the phone apps
 * (crossover); the phone apps call the hosted site for the server part, like Delete my account.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { backupSchema, type Store } from '@/lib/aerd-store';
import { HOSTED_ORIGIN } from '@/lib/aerd-account';
import { isNativeApp } from '@/lib/aerd-reminders';
import { completeSignIn, FinishSignIn, MergeProfilesAsk, KeepSafe, SIGNED_IN_EVENT, SignInSettings, StorageLine, StorageNote, setStartDoor, useLinked, type FleetBackupApp, type PasswordDoor } from '@/lib/fleet-backup/ui';
import { askShown, homeSafety, markAskShown } from '@/lib/fleet-backup/backup-code';
import { Button } from '@/components/ui/button';
import { useAerd } from './app-shell';
import { useReadingLanguage } from './reading-language';
import { isSignedInUser, passwordSignupCall, signUpOutcome } from '@/lib/fleet-backup/client';
import { listenOAuthReturn, providersFor, startOAuth, surfaceNow, type OAuthSetup, type Surface } from '@/lib/fleet-backup/oauth';
import { ensureAutoBackup, FLEET_KEY, HIVES_JOIN } from './extras';
import { backupOnForSignIn, lastBackup, LAST_BACKUP_KEY, useBackupOn } from '@/lib/aerd-backup';

async function token() {
  let { data: { session } } = await supabase.auth.getSession();
  if (!session) { const r = await supabase.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
  return session?.access_token ?? null;
}

/** This backend's sign in emails carry a typed code ({{ .Token }} added to its templates, Dec 12): the code is the main way
 *  in, the link the backup. */
const EMAIL_CODE = true;
/** Sign in choices: Google everywhere (the website and the phone apps, through this app's own Supabase project; the phone
 *  apps come back through com.hivesdaily.app://auth-callback), Apple on iPhone only (rule 4.8), and email and password.
 *  Each provider needs its keys in the Supabase dashboard and the return addresses allowed first (see the hand-off notes). */
const OAUTH: OAuthSetup = { web: ['google'], android: ['google'], ios: ['apple', 'google'] };
const APP_ID = 'com.hivesdaily.app';
const backTo = async () => ((await isNativeApp()) ? HOSTED_ORIGIN || window.location.origin : window.location.origin);
/** Email and password: Sign up, Sign in, Forgot password. A new account gets ONE email: the welcome with its confirm button. */
const PASSWORD: PasswordDoor = {
  signUp: async (email, password) => {
    backupOnForSignIn();
    const native = await isNativeApp(), back = await backTo();
    // HivesDaily's own mailer first: one email, the welcome with the confirm button. Without a mailer, the backend's own sign up.
    const lang = typeof document !== 'undefined' && document.documentElement.lang.startsWith('fr') ? 'fr' : 'en';
    const mine = await passwordSignupCall(native ? HOSTED_ORIGIN : '', { email, password, redirectTo: back, lang });
    if (mine === 'confirm' || mine === 'taken') return mine;
    if (mine === 'weak') throw Object.assign(new Error('Password is too weak.'), { code: 'weak_password' });
    if (mine === 'bad-email') throw Object.assign(new Error('Invalid email.'), { code: 'email_address_invalid' });
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: back } });
    if (error) throw error;
    return signUpOutcome(data);
  },
  signIn: async (email, password) => { backupOnForSignIn(); const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; },
  forgot: async email => { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: await backTo() }); if (error) throw error; },
  resetEnter: async (email, code) => { const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' }); if (error) throw error; },
  setPassword: async password => { const { error } = await supabase.auth.updateUser({ password }); if (error) throw error; },
};

export function useHivesBackupApp(): FleetBackupApp<Store> {
  const [native, setNative] = useState<boolean | null>(null);
  const [surface, setSurface] = useState<Surface | null>(null);
  useEffect(() => { void surfaceNow().then(setSurface).catch(() => setSurface('web')); }, []);
  useEffect(() => { void isNativeApp().then(setNative).catch(() => setNative(true)); }, []);
  const { store, saveStore, profile } = useAerd();
  const { locale } = useReadingLanguage();
  const loggedDays = new Set((profile?.checks ?? []).map(c => c.date)).size;
  const backupOn = useBackupOn();
  return useMemo(() => ({
    key: FLEET_KEY,
    name: 'HivesDaily',
    lang: locale === 'fr-CA' ? 'fr' : 'en',
    origin: async () => (await isNativeApp()) ? HOSTED_ORIGIN : '',
    token,
    linked: async () => { const { data } = await supabase.auth.getUser(); return isSignedInUser(data.user); },
    loggedDays,
    backupOn,
    emailCode: EMAIL_CODE,
    password: PASSWORD,
    native,
    researchShare: Boolean(store?.research?.share),
    silentBackup: typeof localStorage !== 'undefined' && Boolean(lastBackup(localStorage)),
    store,
    parse: d => backupSchema.parse(d),
    save: saveStore,
    push: s => ensureAutoBackup(s, { force: true }),
    join: HIVES_JOIN,
    providers: providersFor(OAUTH, surface),
    signIn: async (how, purpose, email) => {
      backupOnForSignIn();
      const back = await backTo();
      if (how === 'email') {
        if (!email) return;
        // Every email sign in is a real sign in by email (both purposes): never an email change on the automatic account.
        const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: back } });
        if (error) throw error;
        return;
      }
      await startOAuth(supabase.auth as never, how, await surfaceNow(), APP_ID, back);
    },
    readOwnBackup: async () => { const { data, error } = await supabase.from('user_backups').select('data').maybeSingle(); if (error) throw error; return data?.data ?? null; },
    accountId: async () => { const { data } = await supabase.auth.getUser(); return data.user?.id ?? null; },
    enterAccount: async tokenHash => { const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' }); if (error) throw error; },
    verifyEmailCode: async (email, code, purpose) => { const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' }); if (error) throw error; },
    verifyEmailLink: async (tokenHash, type) => { const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }); if (error) throw error; },
  }), [store, saveStore, locale, loggedDays, backupOn, native, surface]);
}

/** Every signed-in control re-reads on SIGNED_IN_EVENT, so a Sign in button never outlives a sign in that finished without a reload. */
let echoOn = false;
function useAuthEcho() {
  useEffect(() => {
    if (echoOn) return;
    echoOn = true;
    let seen: string | undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user, now = u ? `${u.id}|${u.email ?? ''}|${u.is_anonymous ? 'a' : ''}` : '';
      if (seen === now) return;
      seen = now;
      if (event !== 'INITIAL_SESSION') window.setTimeout(() => window.dispatchEvent(new Event(SIGNED_IN_EVENT)), 0);
    });
    return () => { echoOn = false; data.subscription.unsubscribe(); };
  }, []);
}
/** Mounted once in the app frame: finishes a sign in that just came back (email, Google or Apple). No Home card: the
 *  "Save your logs" ask is shown once (after setup or the first check in) and never comes back by itself. */
export function HivesSignInFinisher() {
  const app = useHivesBackupApp() as FleetBackupApp<unknown>;
  const { modal, open } = useAerd();
  const linked = useLinked(app);
  const ref = useRef(app); ref.current = app;
  useEffect(() => {
    let stop = () => {}, live = true;
    void surfaceNow().then(async w => { if (w === 'web' || !live) return; stop = await listenOAuthReturn(supabase.auth as never, APP_ID, ok => void completeSignIn(ref.current, ok)); });
    return () => { live = false; stop(); };
  }, []);
  /* Someone who set up before the ask existed: once, after the first logged day, only when nothing else is open. */
  useEffect(() => {
    if (modal !== '' || linked !== false || app.loggedDays < 1) return;
    try { if (!askShown(localStorage, FLEET_KEY) && homeSafety(localStorage, FLEET_KEY, false, app.loggedDays) === 'ask') { markAskShown(localStorage, FLEET_KEY); open('keep-safe'); } } catch { /* no device storage: stay quiet */ }
  }, [modal, linked, app.loggedDays, open]);
  return <FinishSignIn app={app} />;
}
export async function signOutHere() {
  try { window.localStorage.removeItem(LAST_BACKUP_KEY); } catch { /* nothing to clear */ }
  try { await supabase.auth.signOut({ scope: 'local' }); } finally { window.dispatchEvent(new Event(SIGNED_IN_EVENT)); }
}
/** Top right of every screen: Sign in until a sign in is linked, then Sign out. Neither while the session loads. */
export function HivesAccountButton({ onOpen }: { onOpen: () => void }) {
  const { text } = useReadingLanguage();
  useAuthEcho();
  const app = useHivesBackupApp() as FleetBackupApp<unknown>;
  const linked = useLinked(app);
  const [busy, setBusy] = useState(false);
  if (linked === null) return <span className="inline-block w-11" aria-hidden="true" />;
  if (!linked) return <Button size="sm" className="header-sign-in" data-testid="header-sign-in" onClick={() => { setStartDoor('signin'); onOpen(); }}>{text('Sign in')}</Button>;
  return <Button size="sm" variant="soft" className="header-sign-in" data-testid="header-sign-out" disabled={busy} onClick={() => { setBusy(true); void signOutHere().finally(() => setBusy(false)); }}>{text('Sign out')}</Button>;
}
/** The account screen's title: Sign in or sign up until a sign in is linked, then Your account (as AERDaily). */
export function HivesAccountTitle() {
  const { text } = useReadingLanguage();
  const app = useHivesBackupApp() as FleetBackupApp<unknown>;
  const linked = useLinked(app);
  return <>{text(linked ? 'Your account' : 'Sign in or sign up')}</>;
}
export function HivesBackupSettings() {
  const app = useHivesBackupApp() as FleetBackupApp<unknown>;
  return <div className="stack"><SignInSettings app={app} /><MergeProfilesAsk app={app} /></div>;
}
/** The last setup screen: keep your logs safe on any device (the shared dialog's 'keep-safe'). */
export function HivesKeepSafe({ onDone }: { onDone: () => void }) { const app = useHivesBackupApp() as FleetBackupApp<unknown>; return <KeepSafe app={app} onDone={onDone} />; }
/** Footer: where the logs live, in plain words. */
export function HivesStorageLine() { const app = useHivesBackupApp() as FleetBackupApp<unknown>; return <StorageLine app={app} />; }
/** Settings, before a sign in: where the logs live, with no backup claim. */
export function HivesStorageNote() { const app = useHivesBackupApp() as FleetBackupApp<unknown>; return <StorageNote app={app} />; }
