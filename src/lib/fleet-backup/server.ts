/**
 * Fleet backup code, server side. Runs in each app's own server (/api/public/backup-code), which
 * the website calls on its own origin and the phone apps call on the hosted site, the same way as
 * Delete my account. No database change: the scrambled code lives in the account's app_metadata,
 * which only the server can write.
 *
 * Stored per account: { v, lookup, salt, hash }.
 *  - lookup = HMAC-SHA256(pepper, canonical code): finds the account without keeping the code.
 *  - hash   = PBKDF2-SHA256(canonical code, salt, 100000): proves the code; compared in constant time.
 *  - pepper = HMAC-SHA256(service role key, "fleet-backup-code-v1"): never leaves the server.
 * The code itself is never stored or logged on the server.
 */
export const CODE_ITERATIONS = 100_000;
export const TRIES_PER_HOUR = 5;
const CANONICAL = /^\d{3}(-\d{3}){6}$/;

export type StoredCode = { v: 1; lookup: string; salt: string; hash: string };
type User = { id: string; email?: string | null; is_anonymous?: boolean; app_metadata?: Record<string, unknown> | null };
/** The few admin calls this needs, so tests can stand in for Supabase. */
export type AdminApi = {
  getUser(id: string): Promise<User | null>;
  listUsers(page: number, perPage: number): Promise<User[]>;
  setAppMetadata(id: string, meta: Record<string, unknown>): Promise<void>;
  readBackup(id: string): Promise<{ data: unknown; updated_at: string } | null>;
  moveAccount(from: string, to: string): Promise<void>;
  /** Gives the account an address that can take a one-time sign in, if it has none (see CODE_EMAIL_DOMAIN). */
  setEmail(id: string, email: string): Promise<void>;
  /** A one-time sign in for the account with this address (hashed token for verifyOtp, type magiclink). Sends nothing. */
  signInToken(email: string): Promise<string>;
};
/**
 * An automatic account has no email, and a one-time sign in needs one, so the first device to enter by
 * code gives the account an address on this reserved, undeliverable domain. Nothing is ever sent to it,
 * and the screens never show it (isCodeEmail).
 */
import { CODE_EMAIL_DOMAIN, isCodeEmail } from './client';
export { CODE_EMAIL_DOMAIN, isCodeEmail };
export class BackupCodeError extends Error {
  constructor(readonly kind: 'bad-code' | 'no-match' | 'too-many-tries' | 'server', message: string) { super(message); }
}

const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string): Uint8Array<ArrayBuffer> => new Uint8Array(s.match(/../g)!.map(x => parseInt(x, 16)));
async function hmac(key: string, msg: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
async function pbkdf2(code: string, salt: Uint8Array<ArrayBuffer>) {
  const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: CODE_ITERATIONS }, k, 256));
}
function sameText(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

export async function scramble(serviceKey: string, canonical: string, salt: Uint8Array<ArrayBuffer> = crypto.getRandomValues(new Uint8Array(16))): Promise<StoredCode> {
  const pepper = await hmac(serviceKey, 'fleet-backup-code-v1');
  return { v: 1, lookup: await hmac(pepper, canonical), salt: hex(salt), hash: await pbkdf2(canonical, salt) };
}
const storedOf = (u: User | null) => (u?.app_metadata?.['backup_code'] ?? null) as StoredCode | null;

/** Five wrong or right tries an hour per account, so a code cannot be guessed. */
async function countTry(admin: AdminApi, caller: User, now: number) {
  const recent = ((caller.app_metadata?.['backup_code_tries'] as number[] | undefined) ?? []).filter(t => now - t < 3_600_000);
  if (recent.length >= TRIES_PER_HOUR) throw new BackupCodeError('too-many-tries', 'Too many tries. Wait an hour and try again.');
  await admin.setAppMetadata(caller.id, { ...caller.app_metadata, backup_code_tries: [...recent, now] });
}

async function findOwner(admin: AdminApi, serviceKey: string, canonical: string): Promise<User | null> {
  const pepper = await hmac(serviceKey, 'fleet-backup-code-v1');
  const lookup = await hmac(pepper, canonical);
  for (let page = 1; page < 1000; page++) {
    const users = await admin.listUsers(page, 1000);
    for (const u of users) {
      const s = storedOf(u);
      if (s && sameText(s.lookup, lookup) && sameText(await pbkdf2(canonical, unhex(s.salt)), s.hash)) return u;
    }
    if (users.length < 1000) return null;
  }
  return null;
}

/** Saves (or replaces) the signed-in account's code. */
export async function setCode(admin: AdminApi, serviceKey: string, callerId: string, canonical: string) {
  if (!CANONICAL.test(canonical)) throw new BackupCodeError('bad-code', 'That is not a backup code.');
  const caller = await admin.getUser(callerId);
  if (!caller) throw new BackupCodeError('server', 'Not signed in.');
  await admin.setAppMetadata(callerId, { ...caller.app_metadata, backup_code: await scramble(serviceKey, canonical) });
  return { ok: true as const };
}

/** Looks at the logs behind a code without changing anything, so the phone can restore or join first. */
export async function peekCode(admin: AdminApi, serviceKey: string, callerId: string, canonical: string, now = Date.now()) {
  if (!CANONICAL.test(canonical)) throw new BackupCodeError('bad-code', 'That is not a backup code.');
  const caller = await admin.getUser(callerId);
  if (!caller) throw new BackupCodeError('server', 'Not signed in.');
  await countTry(admin, caller, now);
  const owner = await findOwner(admin, serviceKey, canonical);
  if (!owner) throw new BackupCodeError('no-match', 'That code does not match an account.');
  return { ok: true as const, same: owner.id === callerId, backup: await admin.readBackup(owner.id) };
}

/**
 * After the phone has restored or joined the logs, the account behind the code becomes this one:
 * the code, the research consent records and the backup move here, and the old empty account is removed.
 * The phone then saves its (joined) logs as this account's backup.
 */
export async function claimCode(admin: AdminApi, serviceKey: string, callerId: string, canonical: string, now = Date.now()) {
  if (!CANONICAL.test(canonical)) throw new BackupCodeError('bad-code', 'That is not a backup code.');
  const caller = await admin.getUser(callerId);
  if (!caller) throw new BackupCodeError('server', 'Not signed in.');
  await countTry(admin, caller, now);
  const owner = await findOwner(admin, serviceKey, canonical);
  if (!owner) throw new BackupCodeError('no-match', 'That code does not match an account.');
  if (owner.id === callerId) return { ok: true as const, moved: false };
  await admin.moveAccount(owner.id, callerId);
  const fresh = await admin.getUser(callerId);
  await admin.setAppMetadata(callerId, { ...fresh?.app_metadata, backup_code: storedOf(owner) });
  return { ok: true as const, moved: true };
}

/**
 * Opens the account behind a code on this device, so the website and the phone apps use one account
 * (crossover). Nothing is moved away from that account and it is never removed: every device that
 * entered by code keeps working. This device's own automatic account, if it was a fresh empty one with
 * no email, Apple or Google, is retired after its research consent records move across; the device has
 * already joined its logs into the account's logs before it calls this.
 * Returns a one-time sign in (hashed token) that the device trades for a session (verifyOtp).
 */
export async function enterCode(admin: AdminApi, serviceKey: string, callerId: string, canonical: string, now = Date.now()) {
  if (!CANONICAL.test(canonical)) throw new BackupCodeError('bad-code', 'That is not a backup code.');
  const caller = await admin.getUser(callerId);
  if (!caller) throw new BackupCodeError('server', 'Not signed in.');
  await countTry(admin, caller, now);
  const owner = await findOwner(admin, serviceKey, canonical);
  if (!owner) throw new BackupCodeError('no-match', 'That code does not match an account.');
  if (owner.id === callerId) return { ok: true as const, same: true };
  let email = owner.email ?? '';
  if (!email) { email = `${owner.id}@${CODE_EMAIL_DOMAIN}`; await admin.setEmail(owner.id, email); }
  const token = await admin.signInToken(email);
  // Retiring this device's fresh automatic account is tidying up: if it fails, the device still opens the account.
  if (caller.is_anonymous && !caller.email) await admin.moveAccount(callerId, owner.id).catch(() => {});
  return { ok: true as const, same: false, email, token };
}
