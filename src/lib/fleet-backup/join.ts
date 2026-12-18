/**
 * Joins two piles of logs into one (fleet "I already have logs on another device").
 * Shared by all six apps. A wrong merge is worse than two piles, so this never guesses:
 *
 * - A log is any object with a string `id` inside a list. Every log from both piles ends up in the
 *   result exactly once. Two copies with the same id and the same content become one.
 * - Same id but different content: the join stops and changes nothing (conflict). In a `perDay` list
 *   with `perDayNewest` set (a check in edited while signed out), the copy edited last is kept instead.
 * - Lists named in `perDay` (one entry per date, like daily check ins): two different entries on
 *   the same date are one entry if they match apart from the id; otherwise the join stops.
 * - A log that holds its own lists of logs (a treatment and its doses) is joined inside: its doses
 *   are joined the same way, and its settings come from this phone.
 * - Settings (anything that is not a list of logs) come from this phone, and from the other pile
 *   only where this phone has nothing.
 * - People: the same profile id is one person; otherwise one profile on each side with the same
 *   name and birth year (both filled in) is one person. Anyone else is added as another profile.
 *   If that would go over the app's profile limit, the join stops.
 *
 * The caller still validates the result with the app's own backup schema before saving it.
 */
type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };

export type JoinConflict = { profile: string; list: string; id?: string; date?: string; reason: 'same-id-different' | 'same-day-different' };
export type JoinStats = { fromOther: number; alreadyHere: number };
export type JoinResult<S> =
  | { ok: true; store: S; stats: JoinStats }
  | { ok: false; reason: 'too-many-profiles' | 'conflicts' | 'not-a-store'; conflicts: JoinConflict[] };
/** settingsLists: lists whose entries are set up rather than logged (a treatment): the same id is the same thing, its settings come from this phone and its own logs (doses) are joined. */
/** perDayNewest: a timestamp field; when two different entries share a date, the one edited last is kept instead of stopping. */
export type JoinOptions = { perDayNewest?: string; perDay?: readonly string[]; settingsLists?: readonly string[]; maxProfiles?: number };

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isLog = (v: unknown): v is Obj & { id: string } => isObj(v) && typeof v['id'] === 'string' && v['id'] !== '';
const isLogList = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every(isLog);
const hasNestedLogs = (o: Obj) => Object.values(o).some(isLogList);

/** Stable text form: same content, same text, whatever the key order. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (isObj(v)) return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v ?? null);
}
const withoutId = (o: Obj) => { const { id: _id, ...rest } = o; return canonical(rest); };

type Ctx = { newest?: string | undefined; perDay: ReadonlySet<string>; settingsLists: ReadonlySet<string>; conflicts: JoinConflict[]; stats: JoinStats; profile: string };

function joinLists(here: Obj[], other: Obj[], list: string, ctx: Ctx): Obj[] {
  const out: Obj[] = here.map(x => ({ ...x }));
  const pos = new Map<string, number>();
  out.forEach((x, i) => pos.set(x['id'] as string, i));
  const fromOther = new Set<string>();
  for (const o of other) {
    const i = pos.get(o['id'] as string);
    if (i === undefined) { pos.set(o['id'] as string, out.length); out.push({ ...o }); fromOther.add(o['id'] as string); ctx.stats.fromOther += 1 + countLogs(o); continue; }
    const h = out[i]!;
    if (canonical(h) === canonical(o)) { ctx.stats.alreadyHere++; continue; }
    if (ctx.settingsLists.has(list) || hasNestedLogs(h) || hasNestedLogs(o)) { out[i] = joinObjects(h, o, ctx); continue; }
    // The same check in edited on both sides: the edit made last wins; with no time on either, this phone's stays.
    if (ctx.newest && ctx.perDay.has(list)) { ctx.stats.alreadyHere++; if (String(o[ctx.newest] ?? '') > String(h[ctx.newest] ?? '')) out[i] = { ...o }; continue; }
    ctx.conflicts.push({ profile: ctx.profile, list, id: o['id'] as string, reason: 'same-id-different' });
  }
  if (!ctx.perDay.has(list)) return out;
  // One entry per date: a new date from the other pile is fine; a second entry on a date this phone has is not.
  const byDate = new Map<string, Obj>();
  for (const x of out) if (!fromOther.has(x['id'] as string) && typeof x['date'] === 'string') byDate.set(x['date'], x);
  const lose = new Set<string>();
  const kept = out.filter(x => {
    if (!fromOther.has(x['id'] as string) || typeof x['date'] !== 'string') return true;
    const mine = byDate.get(x['date']);
    if (!mine) { byDate.set(x['date'], x); return true; }
    if (withoutId(mine) === withoutId(x)) { ctx.stats.fromOther--; ctx.stats.alreadyHere++; return false; }
    if (ctx.newest) {
      ctx.stats.fromOther--; ctx.stats.alreadyHere++;
      if (String(x[ctx.newest] ?? '') > String(mine[ctx.newest] ?? '')) { lose.add(mine['id'] as string); byDate.set(x['date'], x); return true; }
      return false;
    }
    ctx.conflicts.push({ profile: ctx.profile, list, id: x['id'] as string, date: x['date'], reason: 'same-day-different' });
    return true;
  });
  return lose.size ? kept.filter(x => !lose.has(x['id'] as string)) : kept;
}

function joinObjects(here: Obj, other: Obj, ctx: Ctx): Obj {
  const out: Obj = { ...here };
  for (const k of Object.keys(other)) {
    const h = here[k], o = other[k];
    const logs = (isLogList(h) || (Array.isArray(h) && h.length === 0)) && (isLogList(o) || (Array.isArray(o) && o.length === 0));
    if (logs && (isLogList(h) || isLogList(o))) out[k] = joinLists((h ?? []) as Obj[], (o ?? []) as Obj[], k, ctx);
    else if (h === undefined || h === null || h === '') out[k] = o as Json; // this phone has nothing here
  }
  return out;
}

const personKey = (p: Obj) => typeof p['name'] === 'string' && p['name'].trim() && typeof p['year'] === 'string' && p['year'].trim() ? `${p['name'].trim().toLowerCase()}|${p['year'].trim()}` : null;

/**
 * `here` is the pile on this phone, `other` the pile from the account being joined.
 * Returns a new store; neither input is changed.
 */
export function joinStores<S>(here: S, other: S, opts: JoinOptions = {}): JoinResult<S> {
  const h = here as unknown, o = other as unknown;
  if (!isObj(h) || !isObj(o) || !Array.isArray(h['profiles']) || !Array.isArray(o['profiles'])) return { ok: false, reason: 'not-a-store', conflicts: [] };
  const conflicts: JoinConflict[] = [];
  const stats: JoinStats = { fromOther: 0, alreadyHere: 0 };
  const perDay = new Set(opts.perDay ?? []);
  const settingsLists = new Set(opts.settingsLists ?? []);
  const mine = (h['profiles'] as Obj[]).map(p => ({ ...p }));
  const theirs = o['profiles'] as Obj[];
  // Pair people: same id first, then one unambiguous name and year match.
  const pairs = new Map<number, number>();
  const used = new Set<number>();
  theirs.forEach((t, j) => { const i = mine.findIndex(m => m['id'] === t['id']); if (i >= 0) { pairs.set(j, i); used.add(i); } });
  theirs.forEach((t, j) => {
    if (pairs.has(j)) return;
    const k = personKey(t); if (!k) return;
    const here = mine.map((m, i) => [m, i] as const).filter(([m, i]) => !used.has(i) && personKey(m) === k);
    const there = theirs.filter((x, jj) => !pairs.has(jj) && personKey(x) === k);
    if (here.length === 1 && there.length === 1) { pairs.set(j, here[0]![1]); used.add(here[0]![1]); }
  });
  const profiles = [...mine];
  theirs.forEach((t, j) => {
    const i = pairs.get(j);
    if (i === undefined) { profiles.push({ ...t }); stats.fromOther += countLogs(t); return; }
    profiles[i] = joinObjects(profiles[i]!, { ...t, id: profiles[i]!['id'] as Json }, { newest: opts.perDayNewest, perDay, settingsLists, conflicts, stats, profile: String(profiles[i]!['id']) });
  });
  if (profiles.length > (opts.maxProfiles ?? 2)) return { ok: false, reason: 'too-many-profiles', conflicts: [] };
  if (conflicts.length) return { ok: false, reason: 'conflicts', conflicts };
  const store: Obj = { ...o, ...h, profiles };
  for (const k of Object.keys(o)) if (k !== 'profiles' && (h[k] === undefined || h[k] === null)) store[k] = o[k]!;
  return { ok: true, store: store as unknown as S, stats };
}

/** Every log id in a store, counted, including logs inside logs. */
export function countLogs(v: unknown): number {
  if (Array.isArray(v)) return v.reduce<number>((n, x) => n + (isLog(x) ? 1 : 0) + countLogs(x), 0);
  if (isObj(v)) return Object.entries(v).reduce((n, [k, x]) => n + (k === 'profiles' ? (x as Obj[]).reduce((m, p) => m + countLogs(p), 0) : countLogs(x)), 0);
  return 0;
}
export function logIds(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) for (const x of v) { if (isLog(x)) out.push(x['id']); logIds(x, out); }
  else if (isObj(v)) for (const [k, x] of Object.entries(v)) { if (k === 'profiles') (x as Obj[]).forEach(p => logIds(p, out)); else logIds(x, out); }
  return out;
}

const unnamed = (p: Obj) => !(typeof p['name'] === 'string' && p['name'].trim());

/**
 * After a join, two profiles with no name may be one person who set up on two devices, or two people.
 * The app never guesses: this only finds the pair to ask about (this phone's own profile first, then the
 * one the join added). The person says yes before mergeProfiles runs.
 */
export function unnamedPair(store: unknown): { keep: string; drop: string } | null {
  if (!isObj(store) || !Array.isArray(store['profiles']) || store['profiles'].length !== 2) return null;
  const [a, b] = store['profiles'] as Obj[];
  if (!isObj(a) || !isObj(b) || typeof a['id'] !== 'string' || typeof b['id'] !== 'string' || a['id'] === b['id']) return null;
  return unnamed(a) && unnamed(b) ? { keep: a['id'], drop: b['id'] } : null;
}

/**
 * Merges profile `drop` into profile `keep` with the join's own rules: every log kept once, a clash
 * (same id or same day logged differently) stops it and changes nothing, settings come from `keep`
 * and fill in from `drop` only where `keep` has nothing. Returns a new store.
 */
export function mergeProfiles<S>(store: S, keep: string, drop: string, opts: JoinOptions = {}): JoinResult<S> {
  const s = store as unknown;
  if (!isObj(s) || !Array.isArray(s['profiles'])) return { ok: false, reason: 'not-a-store', conflicts: [] };
  const profiles = s['profiles'] as Obj[];
  const k = profiles.find(p => p['id'] === keep), d = profiles.find(p => p['id'] === drop);
  if (!k || !d || keep === drop) return { ok: false, reason: 'not-a-store', conflicts: [] };
  const conflicts: JoinConflict[] = [];
  const stats: JoinStats = { fromOther: 0, alreadyHere: 0 };
  const merged = joinObjects(k, { ...d, id: keep }, { newest: opts.perDayNewest, perDay: new Set(opts.perDay ?? []), settingsLists: new Set(opts.settingsLists ?? []), conflicts, stats, profile: keep });
  if (conflicts.length) return { ok: false, reason: 'conflicts', conflicts };
  const out: Obj = { ...s, profiles: profiles.filter(p => p['id'] !== drop).map(p => p['id'] === keep ? merged : p) };
  if (out['active'] === drop) out['active'] = keep;
  return { ok: true, store: out as unknown as S, stats };
}
