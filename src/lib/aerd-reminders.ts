import { addDays, type Treatment } from './aerd-store';
import { doseTimes, scheduledOn, shortName } from './aerd-treatments';
import type { LocalNotificationSchema } from '@capacitor/local-notifications';
import { translate, translateTemplate, type ReadingLanguage } from './aerd-language';

export const PERMISSION_LINE = 'HivesDaily will remind you on this phone when a dose is due.';
export const DOSES_AHEAD = 12;

export type PlannedReminder = { id: number; title: string; at?: Date; daily?: { hour: number; minute: number } };

/** Reminder title: the medicine name stays exactly as written (before any bracket); only the frame is translated. */
export function reminderText(t: Pick<Treatment, 'name' | 'days'>, language: ReadingLanguage = 'en-CA') {
  return translateTemplate(['Time for your ', ''], [shortName(t.name)], language);
}

/** Reminder title for one of several doses a day: which dose it is, so four reminders a day are never four identical lines. */
export function doseReminderText(t: Pick<Treatment, 'name'>, slot: number, of: number, language: ReadingLanguage = 'en-CA') {
  return translateTemplate(['Time for your ', ' (dose ', ' of ', ')'], [shortName(t.name), slot + 1, of], language);
}

function hashId(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 100000; }
function hm(time: string) { const [h, m] = (time || '09:00').split(':').map(Number); return { hour: h ?? 9, minute: m ?? 0 }; }
const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Pure plan of every reminder to schedule on the phone. A treatment taken N times a day gets N reminders a day,
 * one per dose at its own time. Ids: a treatment's block is hashId*100; a daily dose uses the block id for the
 * first dose (unchanged from once a day) and +91..+95 for later doses; dated reminders use +1..+89.
 */
export function planReminders(treatments: Treatment[], now = new Date(), language: ReadingLanguage = 'en-CA'): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const t of treatments) {
    if (!t.reminder || t.days <= 0) continue;
    const base = hashId(t.id) * 100;
    const times = doseTimes(t).map(hm);
    const n = times.length;
    const title = (slot: number) => n > 1 ? doseReminderText(t, slot, n, language) : reminderText(t, language);
    const simpleDaily = t.days === 1 && !t.weekdays?.length && !t.cycle;
    if (simpleDaily) { times.forEach((time, slot) => out.push({ id: slot === 0 ? base : base + 90 + slot, title: title(slot), daily: time })); continue; }
    const simple = t.days > 1 && !t.weekdays?.length && !t.cycle;
    let date = simple ? (t.next || localDate(now)) : localDate(now);
    let k = 0;
    for (let guard = 0; k < DOSES_AHEAD * n && guard < 1000; guard++) {
      if (simple || scheduledOn(t, date)) {
        times.forEach(({ hour, minute }, slot) => {
          const at = new Date(`${date}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`);
          if (at > now && k < DOSES_AHEAD * n) { out.push({ id: base + k + 1, title: title(slot), at }); k++; }
        });
      }
      date = addDays(date, simple ? t.days : 1);
    }
  }
  return out;
}

/** Most reminders kept waiting on the phone at once (iOS keeps 64; leave room). */
export const MAX_PENDING = 60;

/**
 * The plugin is returned inside a plain object on purpose. A Capacitor plugin is a Proxy that answers every
 * property, `then` included, so resolving a promise with it (await, or returning it from an async function)
 * treats it as a thenable and can hang forever. Only ever call its methods; never await the proxy itself.
 */
type LN = typeof import('@capacitor/local-notifications').LocalNotifications;
let core: Promise<typeof import('@capacitor/core')> | null = null;
let notif: Promise<typeof import('@capacitor/local-notifications')> | null = null;
async function native(): Promise<{ LN: LN } | null> {
  // One shared import each: a switch and a sync starting together load the same modules, never two copies.
  const { Capacitor } = await (core ??= import('@capacitor/core'));
  if (!Capacitor.isNativePlatform()) return null;
  const mod = await (notif ??= import('@capacitor/local-notifications'));
  return { LN: mod.LocalNotifications };
}
/** 'ios', 'android' or 'web', for store specific wording. */
export async function nativePlatform(): Promise<string> { try { const { Capacitor } = await (core ??= import('@capacitor/core')); return Capacitor.getPlatform(); } catch { return 'web'; } }
export async function isNativeApp() { try { const { Capacitor } = await import('@capacitor/core'); return Capacitor.isNativePlatform(); } catch { return false; } }

const BRIDGE_TIMEOUT_MS = 4000;
function withTimeout<T>(p:Promise<T>,ms=BRIDGE_TIMEOUT_MS):Promise<T> {
 return Promise.race([p,new Promise<T>((_,reject)=>setTimeout(()=>reject(new Error('bridge-timeout')),ms))]);
}

/** The OS permission dialog waits for a person, so it gets a minute, not the 4 second bridge timeout. */
export const PERMISSION_TIMEOUT_MS = 60_000;
let asking: Promise<string> | null = null;
let askedThisSession = false;
/** One OS prompt at a time: a second caller (for example the sync after a switch flips) waits for the same answer. */
function requestOnce(n: { LN: LN }): Promise<string> {
 if (!asking) {
  askedThisSession = true;
  asking = withTimeout(n.LN.requestPermissions(), PERMISSION_TIMEOUT_MS).then(r => r.display as string).finally(() => { asking = null; });
 }
 return asking;
}
/** Test hook: forget the session's prompt state. */
export function resetPermissionAsk() { asking = null; askedThisSession = false; }

/** Ask in context; shows the plain sentence first. Returns true when allowed. Never asks again once blocked in settings. */
export async function askNativePermission(language: ReadingLanguage = 'en-CA'): Promise<boolean> {
 try {
  const n = await withTimeout(native()); if (!n) return false;
  const display = (await withTimeout(n.LN.checkPermissions())).display;
  if (display === 'granted') return true;
  if (display === 'denied') return false;
  try { const { toast } = await import('sonner'); toast.info(translate(PERMISSION_LINE, language)); } catch { /* note only */ }
  return (await requestOnce(n)) === 'granted';
 } catch { return false; }
}

/** granted: allowed. denied: blocked in phone settings. prompt: never asked. unknown: could not be checked. web: not the phone app. */
export type NativePermissionState = 'granted' | 'denied' | 'prompt' | 'unknown' | 'web';
/** Current notification state for the app, without asking. Never hangs. */
export async function nativePermissionState(): Promise<NativePermissionState> {
 try {
  const n = await withTimeout(native()); if (!n) return 'web';
  const s = (await withTimeout(n.LN.checkPermissions())).display;
  return s === 'granted' ? 'granted' : s === 'denied' ? 'denied' : s.startsWith('prompt') ? 'prompt' : 'unknown';
 } catch { return 'unknown'; }
}
/** How many reminders are waiting on the phone, or null when it cannot be read (or on the web). */
export async function pendingReminderCount(): Promise<number | null> {
 try { const n = await withTimeout(native()); if (!n) return null; return (await withTimeout(n.LN.getPending())).notifications.length; }
 catch { return null; }
}
/**
 * iOS does not show a banner for an app's own notification while that app is open, so the test reminder
 * says up front where to look (owner, Nov 30, 2026).
 */
export const TEST_REMINDER_EXPECT = 'It arrives in about a minute. You will not see it while you are in the app, so lock your phone and check the lock screen.';
export const TEST_REMINDER_SENT = 'Test reminder sent. It arrives in about a minute. You will not see it while you are in the app, so lock your phone and check the lock screen.';
/** One notification, one minute out, through the same native path as real reminders. */
export async function sendTestReminder(): Promise<boolean> {
 try {
  const n = await withTimeout(native()); if (!n) return false;
  if ((await withTimeout(n.LN.checkPermissions())).display !== 'granted') return false;
  const at = new Date(Date.now() + 60_000);
  await withTimeout(n.LN.schedule({ notifications: [{ id: 999001, title: 'HivesDaily', body: 'This is your test reminder.', schedule: { at, allowWhileIdle: true } }] }));
  return true;
 } catch { return false; }
}

/** Next time a planned reminder fires, for ordering. Daily reminders fire at their next clock time. */
export function nextFire(p: PlannedReminder, now = new Date()): number {
  if (p.at) return p.at.getTime();
  const d = new Date(now); d.setHours(p.daily?.hour ?? 9, p.daily?.minute ?? 0, 0, 0);
  if (d <= now) d.setDate(d.getDate() + 1);
  return d.getTime();
}
/** Soonest first, at most MAX_PENDING. */
export function capReminders(plan: PlannedReminder[], now = new Date(), max = MAX_PENDING): PlannedReminder[] {
  return [...plan].sort((a, b) => nextFire(a, now) - nextFire(b, now)).slice(0, max);
}

/** One profile's treatments, with ids kept apart so two profiles never share a reminder (hashId of the treatment id). */
export function profileReminderTreatments(p: { id: string; treatments: Treatment[] }): Treatment[] {
  return p.treatments;
}
/** Every profile on this phone keeps its reminders; switching the active profile changes nothing here. */
export function planAllProfiles(profiles: { id: string; treatments: Treatment[]; readingLanguage?: ReadingLanguage | undefined }[], now = new Date(), language?: ReadingLanguage): PlannedReminder[] {
  return capReminders(profiles.flatMap(p => planReminders(profileReminderTreatments(p), now, language ?? p.readingLanguage ?? 'en-CA')), now);
}

export type ReminderSync =
  | { ok: true; scheduled: number; at: string }
  | { ok: false; reason: 'web' | 'blocked' | 'error'; message: string; at: string };
export const REMINDER_EVENT = 'hives-reminders-changed';
let lastSync: ReminderSync | null = null;
/** The latest scheduling result, so screens can say what is actually true. */
export function lastReminderSync() { return lastSync; }
function record(r: ReminderSync) { lastSync = r; try { window.dispatchEvent(new Event(REMINDER_EVENT)); } catch { /* not in a browser */ } return r; }

let chain: Promise<unknown> = Promise.resolve();
/**
 * Replace every scheduled reminder with the current plan for all profiles. Runs one at a time, cancels
 * everything pending before scheduling, so rescheduling replaces and never stacks. When there is something
 * to schedule and the phone has never been asked (for example treatments restored from a backup), asks once.
 * Returns what happened; never resolves to a silent false.
 */
export function syncNativeReminders(profiles: Parameters<typeof planAllProfiles>[0], language?: ReadingLanguage): Promise<ReminderSync> {
  const run = chain.then(() => syncOnce(profiles, language));
  chain = run.catch(() => undefined);
  return run;
}
async function syncOnce(profiles: Parameters<typeof planAllProfiles>[0], language?: ReadingLanguage): Promise<ReminderSync> {
  const at = new Date().toISOString();
  try {
    const n = await withTimeout(native());
    if (!n) return record({ ok: false, reason: 'web', message: 'Phone reminders only run in the phone app.', at });
    const plan = planAllProfiles(profiles, new Date(), language);
    let display = (await withTimeout(n.LN.checkPermissions())).display;
    // Join a prompt already on screen; otherwise ask only when never asked (plain 'prompt'), once per session.
    // Android's 'prompt-with-rationale' means the person already said no once: never re-prompt on a save.
    if (display !== 'granted' && plan.length) {
      if (asking) display = (await asking) as typeof display;
      else if (display === 'prompt' && !askedThisSession) display = (await requestOnce(n)) as typeof display;
    }
    const pending = await withTimeout(n.LN.getPending());
    if (pending.notifications.length) await withTimeout(n.LN.cancel({ notifications: pending.notifications.map(x => ({ id: x.id })) }));
    if (!plan.length) return record({ ok: true, scheduled: 0, at });
    if (display !== 'granted') return record({ ok: false, reason: 'blocked', message: 'Notifications are off for HivesDaily in your phone Settings.', at });
    const notifications: LocalNotificationSchema[] = plan.map(p => p.daily
      ? { id: p.id, title: 'HivesDaily', body: p.title, schedule: { on: p.daily, allowWhileIdle: true } }
      : { id: p.id, title: 'HivesDaily', body: p.title, schedule: { at: p.at!, allowWhileIdle: true } });
    await withTimeout(n.LN.schedule({ notifications }));
    return record({ ok: true, scheduled: notifications.length, at });
  } catch (e) {
    const msg = e instanceof Error && e.message === 'bridge-timeout' ? 'The phone did not answer in time.' : e instanceof Error && e.message ? e.message : 'Reminders could not be set.';
    return record({ ok: false, reason: 'error', message: msg, at });
  }
}
/** Cancel every waiting reminder, for example after everything on this phone is deleted. */
export async function cancelAllReminders(): Promise<void> {
  const n = await withTimeout(native()); if (!n) return;
  const pending = await withTimeout(n.LN.getPending());
  if (pending.notifications.length) await withTimeout(n.LN.cancel({ notifications: pending.notifications.map(x => ({ id: x.id })) }));
  record({ ok: true, scheduled: 0, at: new Date().toISOString() });
}

/** One plain sentence under a reminder switch saying what is actually true. */
export function reminderStatusLine(on: boolean, usable: boolean, s: { native: boolean | null; permission: NativePermissionState | 'checking'; last: ReminderSync | null }, time: string): string {
  if (!usable) return 'Use log only treatments have no reminder.';
  if (!on) return 'Reminder is off.';
  if (s.native === null || s.permission === 'checking') return 'Checking reminders…';
  if (!s.native) return 'On while HivesDaily is open in this browser. Use Add to calendar to be reminded when it is closed.';
  if (s.permission === 'denied' || (s.last && !s.last.ok && s.last.reason === 'blocked')) return 'Blocked by phone settings. Turn on notifications for HivesDaily in your phone Settings.';
  if (s.last && !s.last.ok && s.last.reason === 'error') return 'Could not be set on this phone. Open Reminder check in Settings to try again.';
  if (s.permission === 'unknown') return 'Could not be checked. Open Reminder check in Settings to try again.';
  if (s.permission === 'prompt') return 'Waiting for your permission to send notifications.';
  return `On and set for ${time} on this phone.`;
}

/** Calendar file for the next dose with an alert at the reminder time; a treatment taken N times a day gets one repeating event per dose. */
export function calendarFile(t: Treatment, language: ReadingLanguage = 'en-CA') {
  const d = t.next.replaceAll('-', '');
  const times = doseTimes(t); const n = times.length;
  const byDay = t.weekdays?.length ? `;BYDAY=${t.weekdays.map(d => ['SU','MO','TU','WE','TH','FR','SA'][d]).join(',')}` : '';
  const rule = t.days > 0 ? (byDay ? `\r\nRRULE:FREQ=WEEKLY${byDay}` : `\r\nRRULE:FREQ=DAILY;INTERVAL=${t.days}`) : '';
  const events = times.map((time, slot) => {
    const { hour, minute } = hm(time);
    const tm = `${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}00`;
    const text = n > 1 ? doseReminderText(t, slot, n, language) : reminderText(t, language);
    return `BEGIN:VEVENT\r\nUID:${t.id}${n > 1 ? `-${slot + 1}` : ''}@hivesdaily\r\nDTSTAMP:${d}T000000Z\r\nDTSTART:${d}T${tm}\r\nDURATION:PT15M${rule}\r\nSUMMARY:${text}\r\nBEGIN:VALARM\r\nTRIGGER:PT0M\r\nACTION:DISPLAY\r\nDESCRIPTION:${text}\r\nEND:VALARM\r\nEND:VEVENT`;
  });
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//HivesDaily//EN\r\n${events.join('\r\n')}\r\nEND:VCALENDAR`;
}
