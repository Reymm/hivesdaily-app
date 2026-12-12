import { useEffect, useState } from 'react';
/** Automatic backup preferences, kept on the phone. Backup is on unless the user deleted their account. */
export const BACKUP_OFF_KEY = 'hives-backup-off';
export const LAST_BACKUP_KEY = 'hives-last-backup';
export const BACKUP_EVENT = 'hives-backup-changed';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;
export function backupEnabled(s: Storage) { return s.getItem(BACKUP_OFF_KEY) !== '1'; }
/** After "Delete my account" backup stays off until the user turns it back on. */
export function turnBackupOff(s: Storage) { s.setItem(BACKUP_OFF_KEY, '1'); s.removeItem(LAST_BACKUP_KEY); }
export function turnBackupOn(s: Storage) { s.removeItem(BACKUP_OFF_KEY); }
export function recordBackup(s: Storage, at = new Date()) { s.setItem(LAST_BACKUP_KEY, at.toISOString()); }
export function lastBackup(s: Storage) { return s.getItem(LAST_BACKUP_KEY); }

/** The account this phone last backed up to. A different or missing account means look before pushing. */
export const BACKUP_USER_KEY = 'hives-backup-user';
/** The last automatic backup failure, shown in Settings until a backup succeeds. */
export const BACKUP_ERROR_KEY = 'hives-backup-error';
/** A cloud backup this phone did not back up over, waiting for the user to restore it or keep this phone's data. */
export const RESTORE_OFFER_KEY = 'hives-restore-offer';

export type BackupError = { at: string; message: string };
export function recordBackupError(s: Storage, message: string, at = new Date()) { s.setItem(BACKUP_ERROR_KEY, JSON.stringify({ at: at.toISOString(), message })); }
export function backupError(s: Storage): BackupError | null { try { const v = s.getItem(BACKUP_ERROR_KEY); return v ? JSON.parse(v) as BackupError : null; } catch { return null; } }
export function clearBackupError(s: Storage) { s.removeItem(BACKUP_ERROR_KEY); }

/** newer: the cloud copy was written by another phone after this phone's last backup. */
export type RestoreOffer = { userId: string; updatedAt: string; localFresh: boolean; newer?: boolean };
export function restoreOffer(s: Storage): RestoreOffer | null { try { const v = s.getItem(RESTORE_OFFER_KEY); return v ? JSON.parse(v) as RestoreOffer : null; } catch { return null; } }
export function setRestoreOffer(s: Storage, o: RestoreOffer) { s.setItem(RESTORE_OFFER_KEY, JSON.stringify(o)); }
export function clearRestoreOffer(s: Storage) { s.removeItem(RESTORE_OFFER_KEY); }
export function markBackedUpTo(s: Storage, userId: string) { s.setItem(BACKUP_USER_KEY, userId); s.removeItem(RESTORE_OFFER_KEY); }

/** The cloud copy's updated_at as this phone last wrote or restored it. */
export const CLOUD_AT_KEY = 'hives-backup-cloud-at';
export function markCloudWrite(s: Storage, updatedAt: string) { s.setItem(CLOUD_AT_KEY, updatedAt); }
/**
 * True when another phone wrote the cloud copy after this phone last wrote or restored it, so this phone's
 * older store must not be pushed over it. Falls back to the last backup time for phones that backed up
 * before this key existed. Unknown either way means push, as before.
 */
export function cloudIsNewer(s: Storage, remoteUpdatedAt: string | null | undefined): boolean {
  const known = Date.parse(s.getItem(CLOUD_AT_KEY) ?? s.getItem(LAST_BACKUP_KEY) ?? '');
  const remote = Date.parse(remoteUpdatedAt ?? '');
  return Number.isFinite(known) && Number.isFinite(remote) && remote > known;
}

type StoreLike = { profiles: { id: string; checks: unknown[]; reactions: unknown[]; flares: unknown[]; moods: unknown[]; periods: unknown[]; treatments: { history: unknown[]; notes: unknown[] }[] }[] };
/** True when nothing has been logged on this phone yet: an empty profile or one straight out of setup. */
export function isFreshStore(store: StoreLike | null | undefined): boolean {
  if (!store) return true;
  return store.profiles.every(p => !p.checks.length && !p.reactions.length && !p.flares.length && !p.moods.length && !p.periods.length && p.treatments.every(t => !t.history.length && !t.notes.length));
}

/**
 * Whether an automatic backup may overwrite the account's cloud copy.
 * push: this phone already backs up to this account, there is no cloud copy yet, or the cloud copy is the same data (shares a profile).
 * offer-restore: the cloud copy is someone's real data and this phone has nothing logged yet — never push over it.
 * ask: both have their own data; never choose for the user.
 */
export function backupDecision(a: { userId: string; backedUpTo: string | null; remote: StoreLike | null; local: StoreLike }): 'push' | 'offer-restore' | 'ask' {
  if (a.backedUpTo === a.userId || !a.remote) return 'push';
  const ids = new Set(a.local.profiles.map(p => p.id));
  if (a.remote.profiles?.some(p => ids.has(p.id))) return 'push';
  return isFreshStore(a.local) ? 'offer-restore' : 'ask';
}

/** Local "delete everything on this phone": forget this phone's backup state only. The cloud copy is never touched. */
/** Also forgets the crossover's last agreed copy ('hives-sync-base'), so a phone wiped on purpose never reads as "all logs deleted" and wipes the account. */
export function forgetLocalBackupState(s: Storage) { [LAST_BACKUP_KEY, BACKUP_USER_KEY, BACKUP_ERROR_KEY, RESTORE_OFFER_KEY, CLOUD_AT_KEY, 'hives-sync-base'].forEach(k => s.removeItem(k)); }

/** Live "is automatic backup on" for screens that say so (it is off only after Delete my account). */
export function useBackupOn(): boolean {
  const [on, setOn] = useState(true);
  useEffect(() => { const read = () => setOn(backupEnabled(localStorage)); read(); window.addEventListener(BACKUP_EVENT, read); return () => window.removeEventListener(BACKUP_EVENT, read); }, []);
  return on;
}
/** Signing in is a choice to back up: turn automatic backup back on and tell the screens. */
export function backupOnForSignIn() { turnBackupOn(localStorage); window.dispatchEvent(new Event(BACKUP_EVENT)); }
