/**
 * HivesDaily's adapter for the fleet backup code screens (src/lib/fleet-backup, shared word for word
 * with every app in the fleet). Same screens and the same account on the website and in the phone apps
 * (crossover); the phone apps call the hosted site for the server part, like Delete my account.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { backupSchema, type Store } from '@/lib/aerd-store';
import { HOSTED_ORIGIN } from '@/lib/aerd-account';
import { isNativeApp } from '@/lib/aerd-reminders';
import { completeSignIn, FinishSignIn, MergeProfilesAsk, HomeSafety, KeepSafe, SignInSettings, StorageLine, StorageNote, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { useAerd } from './app-shell';
import { useReadingLanguage } from './reading-language';
import { isSignedInUser } from '@/lib/fleet-backup/client';
import { listenOAuthReturn, providersFor, startOAuth, surfaceNow, type OAuthSetup, type Surface } from '@/lib/fleet-backup/oauth';
import { ensureAutoBackup, FLEET_KEY } from './extras';
import { backupOnForSignIn, lastBackup, useBackupOn } from '@/lib/aerd-backup';

async function token() {
  let { data: { session } } = await supabase.auth.getSession();
  if (!session) { const r = await supabase.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
  return session?.access_token ?? null;
}

/** This backend's sign in emails carry a typed code ({{ .Token }} added to its templates, Dec 12): the code is the main way
 *  in, the link the backup. */
const EMAIL_CODE = true;
/** Google and Apple, per surface (one account system, Dec 12). A provider is listed only once this app's backend has its
 *  keys and the sign in has been seen to finish there, so no dead button shows. iOS shows Google only with Apple (rule 4.8).
 *  Phone apps come back through com.hivesdaily.app://auth-callback (registered in the native projects). */
const OAUTH: OAuthSetup = { web: [], android: [], ios: [] };
const APP_ID = 'com.hivesdaily.app';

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
    native,
    researchShare: Boolean(store?.research?.share),
    silentBackup: typeof localStorage !== 'undefined' && Boolean(lastBackup(localStorage)),
    store,
    parse: d => backupSchema.parse(d),
    save: saveStore,
    push: s => ensureAutoBackup(s, { force: true }),
    join: { perDay: ['checks'], settingsLists: ['treatments'], maxProfiles: 2 },
    providers: providersFor(OAUTH, surface),
    signIn: async (how, purpose, email) => {
      backupOnForSignIn();
      const back = (await isNativeApp()) ? HOSTED_ORIGIN || window.location.origin : window.location.origin;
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

/** Phone apps: a Google or Apple sign in comes back into the app here, and the logs join as for an email sign in. */
function useOAuthReturn(app: FleetBackupApp<unknown>) {
  const ref = useRef(app); ref.current = app;
  useEffect(() => {
    let stop = () => {}, live = true;
    void surfaceNow().then(async w => { if (w === 'web' || !live) return; stop = await listenOAuthReturn(supabase.auth as never, APP_ID, ok => void completeSignIn(ref.current, ok)); });
    return () => { live = false; stop(); };
  }, []);
}
export function HivesBackupReminder() { const app = useHivesBackupApp(); useOAuthReturn(app as FleetBackupApp<unknown>); return <><FinishSignIn app={app as FleetBackupApp<unknown>} /><HomeSafety app={app as FleetBackupApp<unknown>} /></>; }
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
