import { addDays, today, type ClearancePlan, type Treatment } from './aerd-store';
import { scheduledOn, shortName } from './aerd-treatments';
import type { LocalNotificationSchema } from '@capacitor/local-notifications';
import { translate, translateTemplate, type ReadingLanguage } from './aerd-language';

export const PERMISSION_LINE = 'BroncDaily will remind you on this phone when a dose or a clearance session is due.';
export const DOSES_AHEAD = 12;

export type PlannedReminder = { id: number; title: string; at?: Date; daily?: { hour: number; minute: number } };

export function reminderText(t: Pick<Treatment, 'name' | 'days'> & { kind?: string }, language: ReadingLanguage = 'en-CA') {
  return translateTemplate(['Time for your ', ''], [t.kind === 'Clearance' ? translate(t.name, language) : shortName(t.name)], language);
}

/** Clearance plan reminders, one per session time, run through the same reminder code as treatments. */
export function clearanceReminders(plan: ClearancePlan | undefined): Treatment[] {
  if (!plan?.reminder || plan.timesPerDay <= 0) return [];
  return plan.times.slice(0, plan.timesPerDay).filter(Boolean).map((time, i) => ({ id: `clearance-${i}`, name: 'airway clearance', kind: 'Clearance', days: 1, next: '', dose: '', reminder: true, time, started: '', notes: [], history: [] }));
}

function hashId(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 100000; }
function hm(time: string) { const [h, m] = (time || '09:00').split(':').map(Number); return { hour: h ?? 9, minute: m ?? 0 }; }

/** Pure plan of every reminder to schedule on the phone. */
export function planReminders(treatments: Treatment[], now = new Date(), language: ReadingLanguage = 'en-CA'): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const t of treatments) {
    if (!t.reminder || t.days <= 0) continue;
    const base = hashId(t.id) * 100;
    const { hour, minute } = hm(t.time);
    const title = reminderText(t, language);
    const simpleDaily = t.days === 1 && !t.weekdays?.length && !t.cycle;
    if (simpleDaily) { out.push({ id: base, title, daily: { hour, minute } }); continue; }
    const simple = t.days > 1 && !t.weekdays?.length && !t.cycle;
    let date = simple ? (t.next || today()) : today();
    let k = 0;
    for (let guard = 0; k < DOSES_AHEAD && guard < 1000; guard++) {
      const at = new Date(`${date}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`);
      if (at > now && (simple || scheduledOn(t, date))) { out.push({ id: base + k + 1, title, at }); k++; }
      date = addDays(date, simple ? t.days : 1);
    }
  }
  return out;
}

async function native() {
  const { Capacitor } = await import('@capacitor/core');
  if (!Capacitor.isNativePlatform()) return null;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  return LocalNotifications;
}
export async function isNativeApp() { try { const { Capacitor } = await import('@capacitor/core'); return Capacitor.isNativePlatform(); } catch { return false; } }

const BRIDGE_TIMEOUT_MS = 4000;
function withTimeout<T>(p:Promise<T>,ms=BRIDGE_TIMEOUT_MS):Promise<T> {
 return Promise.race([p,new Promise<T>((_,reject)=>setTimeout(()=>reject(new Error('bridge-timeout')),ms))]);
}

/** Ask in context; shows the plain sentence first. Returns true when allowed. */
export async function askNativePermission(language: ReadingLanguage = 'en-CA'): Promise<boolean> {
 try {
  const LN = await withTimeout(native()); if (!LN) return false;
  if ((await withTimeout(LN.checkPermissions())).display === 'granted') return true;
  try { const { toast } = await import('sonner'); toast.info(translate(PERMISSION_LINE, language)); } catch { /* note only */ }
  return (await withTimeout(LN.requestPermissions())).display === 'granted';
 } catch { return false; }
}

export type NativePermissionState = 'granted' | 'denied' | 'unknown';
/** Current notification state for the app, without asking. Never hangs. */
export async function nativePermissionState(): Promise<NativePermissionState> {
 try {
  const LN = await withTimeout(native()); if (!LN) return 'unknown';
  const s = (await withTimeout(LN.checkPermissions())).display;
  return s === 'granted' ? 'granted' : s === 'denied' ? 'denied' : 'unknown';
 } catch { return 'unknown'; }
}
/** One notification, one minute out, through the same native path as real reminders. */
export async function sendTestReminder(): Promise<boolean> {
 try {
  const LN = await withTimeout(native()); if (!LN) return false;
  if ((await withTimeout(LN.checkPermissions())).display !== 'granted') return false;
  const at = new Date(Date.now() + 60_000);
  await withTimeout(LN.schedule({ notifications: [{ id: 999001, title: 'BroncDaily', body: 'This is your test reminder.', schedule: { at, allowWhileIdle: true } }] }));
  return true;
 } catch { return false; }
}

/** Replace every scheduled reminder with the current plan. No prompt here. */
export async function syncNativeReminders(treatments: Treatment[], language: ReadingLanguage = 'en-CA') {
  const LN = await native(); if (!LN) return;
  if ((await LN.checkPermissions()).display !== 'granted') return;
  const pending = await LN.getPending();
  if (pending.notifications.length) await LN.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
  const plan = planReminders(treatments, new Date(), language);
  if (!plan.length) return;
  const notifications: LocalNotificationSchema[] = [];
  for (const p of plan) {
    if (p.daily) notifications.push({id:p.id,title:'BroncDaily',body:p.title,schedule:{on:p.daily,allowWhileIdle:true}});
    else if (p.at) notifications.push({id:p.id,title:'BroncDaily',body:p.title,schedule:{at:p.at,allowWhileIdle:true}});
  }
  await LN.schedule({ notifications });
}

/** Calendar file for the next dose with an alert at the reminder time. */
export function calendarFile(t: Treatment, language: ReadingLanguage = 'en-CA') {
  const d = t.next.replaceAll('-', ''); const { hour, minute } = hm(t.time);
  const tm = `${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}00`;
  const byDay = t.weekdays?.length ? `;BYDAY=${t.weekdays.map(d => ['SU','MO','TU','WE','TH','FR','SA'][d]).join(',')}` : '';
  const rule = t.days > 0 ? (byDay ? `\r\nRRULE:FREQ=WEEKLY${byDay}` : `\r\nRRULE:FREQ=DAILY;INTERVAL=${t.days}`) : '';
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//BroncDaily//EN\r\nBEGIN:VEVENT\r\nUID:${t.id}@broncdaily\r\nDTSTAMP:${d}T000000Z\r\nDTSTART:${d}T${tm}\r\nDURATION:PT15M${rule}\r\nSUMMARY:${reminderText(t, language)}\r\nBEGIN:VALARM\r\nTRIGGER:PT0M\r\nACTION:DISPLAY\r\nDESCRIPTION:${reminderText(t, language)}\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR`;
}
