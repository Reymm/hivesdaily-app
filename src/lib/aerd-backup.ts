/** Automatic backup preferences, kept on the phone. Backup is on unless the user deleted their account. */
export const BACKUP_OFF_KEY = 'bronc-backup-off';
export const LAST_BACKUP_KEY = 'bronc-last-backup';
export const BACKUP_EVENT = 'bronc-backup-changed';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;
export function backupEnabled(s: Storage) { return s.getItem(BACKUP_OFF_KEY) !== '1'; }
/** After "Delete my account" backup stays off until the user turns it back on. */
export function turnBackupOff(s: Storage) { s.setItem(BACKUP_OFF_KEY, '1'); s.removeItem(LAST_BACKUP_KEY); }
export function turnBackupOn(s: Storage) { s.removeItem(BACKUP_OFF_KEY); }
export function recordBackup(s: Storage, at = new Date()) { s.setItem(LAST_BACKUP_KEY, at.toISOString()); }
export function lastBackup(s: Storage) { return s.getItem(LAST_BACKUP_KEY); }
