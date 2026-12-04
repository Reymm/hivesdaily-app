/**
 * Keeps one account's logs the same on every device that uses it (the website and the phone apps).
 * Shared by all six apps.
 *
 * Every backup first reads the account's copy and merges it with this device's logs against the
 * copy both last agreed on (the "base"), then writes the result. So two devices on one account never
 * overwrite each other:
 *
 * - A log added on either side is kept.
 * - A log changed on one side only takes that change.
 * - A log removed on one side is removed, unless the other side changed it since (then it stays).
 * - The same setting or field changed differently on both sides: this device's value is kept.
 * - With no base yet (first sync of this device with this account) nothing is removed: the two
 *   sides are joined by id.
 *
 * Joining two separate piles for the first time (matching people by name and year, refusing on a
 * clash) is joinStores in join.ts; restore, join and sign in use that, then record the base here.
 */
import { canonical } from './join';

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isLog = (v: unknown): v is Obj & { id: string } => isObj(v) && typeof v['id'] === 'string' && v['id'] !== '';
const isLogs = (v: unknown): v is Obj[] => Array.isArray(v) && v.every(isLog);
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b);
const MISSING = undefined;

function merge(base: unknown, here: unknown, there: unknown): unknown {
  if (same(here, there)) return here;
  if (base !== MISSING && same(here, base)) return there;
  if (base !== MISSING && same(there, base)) return here;
  if (isLogs(here) && isLogs(there) && (base === MISSING || isLogs(base))) return mergeLogs(base as Obj[] | undefined, here, there);
  if (isObj(here) && isObj(there)) {
    const b = isObj(base) ? base : undefined;
    const out: Obj = {};
    for (const k of new Set([...Object.keys(here), ...Object.keys(there)])) {
      const v = merge(b ? b[k] : MISSING, here[k], there[k]);
      if (v !== MISSING) out[k] = v as Json;
    }
    return out;
  }
  if (here === MISSING) return there;
  if (there === MISSING) return base === MISSING ? here : here; // changed here, removed there: the change stays
  return here; // both changed the same value differently: this device's value
}

function mergeLogs(base: Obj[] | undefined, here: Obj[], there: Obj[]): Obj[] {
  const b = new Map((base ?? []).map(x => [x['id'] as string, x]));
  const h = new Map(here.map(x => [x['id'] as string, x]));
  const t = new Map(there.map(x => [x['id'] as string, x]));
  const order = [...here.map(x => x['id'] as string), ...there.map(x => x['id'] as string).filter(id => !h.has(id))];
  const out: Obj[] = [];
  for (const id of order) {
    const bx = b.get(id), hx = h.get(id), tx = t.get(id);
    if (hx && tx) { out.push(merge(bx, hx, tx) as Obj); continue; }
    const only = (hx ?? tx)!;
    // On one side only: new there (keep), or removed on the other side (drop, unless changed since the base).
    if (!bx || !same(bx, only)) out.push(only);
  }
  return out;
}

/** The merged store. `base` is the copy this device and the account last agreed on (null if none). */
export function syncStores<S>(base: S | null, here: S, there: S | null): S {
  if (there === null || there === undefined) return here;
  return merge(base ?? MISSING, here, there) as S;
}
export const sameStore = (a: unknown, b: unknown) => same(a, b);

/** The base, kept per app and per account, so a different account never merges against it. */
const baseKey = (app: string) => `${app}-sync-base`;
export function readBase<S>(s: Storage, app: string, accountId: string): S | null {
  try { const v = JSON.parse(s.getItem(baseKey(app)) ?? 'null') as { account?: string; data?: S } | null; return v && v.account === accountId ? v.data ?? null : null; } catch { return null; }
}
export function writeBase(s: Storage, app: string, accountId: string, data: unknown) {
  try { s.setItem(baseKey(app), JSON.stringify({ account: accountId, data })); } catch { /* storage full: next sync joins by id */ }
}
export function forgetBase(s: Storage, app: string) { s.removeItem(baseKey(app)); }

/** Tells the app that a sync brought in logs from another device, so the screen shows them. */
export const SYNC_EVENT = 'fleet-sync-merged';

/**
 * For each app's backup: merge this device's logs with the account's copy before writing. `changed`
 * means logs came in from another device, so the app saves them here and shows them. After the write
 * succeeds, call writeBase with the same store.
 */
export function mergeForBackup<S>(s: Storage, app: string, accountId: string, here: S, there: unknown | null, parse: (d: unknown) => S): { store: S; changed: boolean } {
  if (there === null || there === undefined) return { store: here, changed: false };
  const remote = parse(there);
  const merged = parse(syncStores(readBase<S>(s, app, accountId), here, remote));
  return { store: merged, changed: !sameStore(merged, here) };
}
