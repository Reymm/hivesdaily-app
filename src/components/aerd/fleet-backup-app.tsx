/**
 * HivesDaily's adapter for the fleet backup code screens (src/lib/fleet-backup, shared word for word
 * with every app in the fleet). Same screens and the same account on the website and in the phone apps
 * (crossover); the phone apps call the hosted site for the server part, like Delete my account.
 */
import { useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { backupSchema, type Store } from '@/lib/aerd-store';
import { HOSTED_ORIGIN } from '@/lib/aerd-account';
import { isNativeApp } from '@/lib/aerd-reminders';
import { BackupCodeCard, FinishSignIn, HomeSafety, LinkSignIn, RestoreLogs, type FleetBackupApp } from '@/lib/fleet-backup/ui';
import { useAerd } from './app-shell';
import { useReadingLanguage } from './reading-language';
import { isCodeEmail } from '@/lib/fleet-backup/client';
import { attachEmail, ensureAutoBackup, FLEET_KEY } from './extras';

async function token() {
  let { data: { session } } = await supabase.auth.getSession();
  if (!session) { const r = await supabase.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
  return session?.access_token ?? null;
}

export function useHivesBackupApp(): FleetBackupApp<Store> {
  const { store, saveStore, profile } = useAerd();
  const { locale } = useReadingLanguage();
  const loggedDays = new Set((profile?.checks ?? []).map(c => c.date)).size;
  return useMemo(() => ({
    key: FLEET_KEY,
    name: 'HivesDaily',
    lang: locale === 'fr-CA' ? 'fr' : 'en',
    origin: async () => (await isNativeApp()) ? HOSTED_ORIGIN : '',
    token,
    linked: async () => { const { data } = await supabase.auth.getUser(); const u = data.user; return Boolean(u && !u.is_anonymous && ((u.email && !isCodeEmail(u.email)) || (u.identities ?? []).some(i => i.provider !== 'anonymous' && i.provider !== 'email'))); },
    loggedDays,
    store,
    parse: d => backupSchema.parse(d),
    save: saveStore,
    push: s => ensureAutoBackup(s, { force: true }),
    join: { perDay: ['checks'], settingsLists: ['treatments'], maxProfiles: 2 },
    /* Apple and Google need Lovable's sign in service (/~oauth/initiate). This app's website is on Cloudflare and
       the phone apps are local files, so neither has it: offer email and the backup code only (AERDaily QA 5). */
    providers: [],
    signIn: async (how, purpose, email) => {
      const back = (await isNativeApp()) ? HOSTED_ORIGIN || window.location.origin : window.location.origin;
      if (how === 'email') {
        if (!email) return;
        if (purpose === 'link') { await attachEmail(email); return; }
        const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: back } });
        if (error) throw error;
        return;
      }
      const r = await lovable.auth.signInWithOAuth(how, { redirect_uri: back });
      if (r && 'error' in r && r.error) throw r.error;
    },
    readOwnBackup: async () => { const { data, error } = await supabase.from('user_backups').select('data').maybeSingle(); if (error) throw error; return data?.data ?? null; },
    accountId: async () => { const { data } = await supabase.auth.getUser(); return data.user?.id ?? null; },
    enterAccount: async tokenHash => { const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' }); if (error) throw error; },
    verifyEmailCode: async (email, code, purpose) => { const { error } = await supabase.auth.verifyOtp({ email, token: code, type: purpose === 'link' ? 'email_change' : 'email' }); if (error) throw error; },
  }), [store, saveStore, locale, loggedDays]);
}

export function HivesBackupReminder() { const app = useHivesBackupApp(); return <><FinishSignIn app={app as FleetBackupApp<unknown>} /><HomeSafety app={app as FleetBackupApp<unknown>} /></>; }
export function HivesBackupSettings() {
  const app = useHivesBackupApp() as FleetBackupApp<unknown>;
  return <div className="stack"><LinkSignIn app={app} /><BackupCodeCard app={app} compact /><RestoreLogs app={app} /><RestoreLogs app={app} join /></div>;
}
