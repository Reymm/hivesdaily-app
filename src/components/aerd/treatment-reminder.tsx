import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bell, RefreshCw } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { askNativePermission, isNativeApp, sendTestReminder, TEST_REMINDER_EXPECT, TEST_REMINDER_SENT, lastReminderSync, reminderStatusLine, nativePermissionState, pendingReminderCount, REMINDER_EVENT, type NativePermissionState, type ReminderSync } from '@/lib/aerd-reminders';
import type { Treatment } from '@/lib/aerd-store';
import { doseTimes, withDoseTimes } from '@/lib/aerd-treatments';
import { useAerd } from './app-shell';
import { useReadingLanguage } from './reading-language';

export type ReminderStatus = { native: boolean | null; permission: NativePermissionState | 'checking'; pending: number | null; last: ReminderSync | null; refresh: () => void };

/** What is actually true about reminders on this device, re-read whenever reminders are rescheduled. */
export function useReminderStatus(): ReminderStatus {
  const [native, setNative] = useState<boolean | null>(null);
  const [permission, setPermission] = useState<ReminderStatus['permission']>('checking');
  const [pending, setPending] = useState<number | null>(null);
  const [last, setLast] = useState<ReminderSync | null>(lastReminderSync());
  const refresh = useCallback(() => {
    setLast(lastReminderSync());
    void isNativeApp().then(async n => {
      setNative(n);
      if (!n) { setPermission(typeof Notification === 'undefined' ? 'unknown' : Notification.permission === 'granted' ? 'granted' : Notification.permission === 'denied' ? 'denied' : 'prompt'); setPending(null); return; }
      setPermission(await nativePermissionState());
      setPending(await pendingReminderCount());
    });
  }, []);
  useEffect(() => { refresh(); window.addEventListener(REMINDER_EVENT, refresh); return () => window.removeEventListener(REMINDER_EVENT, refresh); }, [refresh]);
  return { native, permission, pending, last, refresh };
}

/** Turning a reminder on saves first, then asks the phone; the status line then reports the real outcome. */
async function turnOnAsk(readText: (s: string) => string) {
  try {
    if (await isNativeApp()) {
      if (await askNativePermission()) return;
      const state = await nativePermissionState();
      if (state !== 'denied') toast.error(readText('Reminders did not answer. Try again, or check HivesDaily under Notifications in your phone Settings.'));
    }
  } catch { toast.error(readText('Reminders did not answer. Try again, or check HivesDaily under Notifications in your phone Settings.')); }
}

export function TreatmentReminder({ treatment: t }: { treatment: Treatment }) {
  const { text: readText } = useReadingLanguage();
  const { update } = useAerd();
  const status = useReminderStatus();
  async function toggle(on: boolean) {
    update(p => ({ ...p, treatments: p.treatments.map(m => m.id === t.id ? { ...m, reminder: on } : m) }));
    if (on) await turnOnAsk(s => String(readText(s)));
    status.refresh();
  }
  const times = doseTimes(t);
  const setTime = (slot: number, time: string) => { if (time) update(p => ({ ...p, treatments: p.treatments.map(m => m.id === t.id ? withDoseTimes(m, doseTimes(m).map((x, i) => i === slot ? time : x)) : m) })); };
  return <div className="mt-4 border-t border-border pt-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="flex items-center gap-3 text-sm font-bold"><Switch aria-label={`Reminder for ${t.name}`} checked={t.reminder} disabled={t.days <= 0} onCheckedChange={on => void toggle(on)} />{readText("Reminder")}</label>
      {times.length === 1 && <label className="flex items-center gap-2 text-sm">{readText("Time")}<input aria-label={`Reminder time for ${t.name}`} type="time" className="field w-32" disabled={t.days <= 0} value={t.time} onChange={e => setTime(0, e.target.value)} /></label>}
    </div>
    {times.length > 1 && <div className="grid grid-cols-2 gap-2 mt-3" role="group" aria-label={readText("Dose times")}>{times.map((time, slot) => <label key={slot} className="flex items-center justify-between gap-2 text-sm">{readText(`Dose ${slot + 1}`)}<input aria-label={`Reminder time for ${t.name}, dose ${slot + 1}`} type="time" className="field w-28" value={time} onChange={e => setTime(slot, e.target.value)} /></label>)}</div>}
    <p className="text-sm mt-3 text-muted-foreground" role="status" data-testid="reminder-status">{readText(reminderStatusLine(t.reminder, t.days > 0, status, times.join(', ')))}</p>
  </div>;
}

const PERMISSION_TEXT: Record<ReminderStatus['permission'], string> = { granted: 'Allowed', denied: 'Blocked in settings', prompt: 'Not asked yet', unknown: 'Could not be checked', web: 'Not the phone app', checking: 'Checking…' };

/** Reads back what the device says: phone app or web, permission, and how many reminders are waiting. */
export function ReminderCheck() {
  const { text: readText, locale } = useReadingLanguage();
  const s = useReminderStatus();
  const [test, setTest] = useState<'' | 'sent' | 'failed'>('');
  const row = (k: string, v: string) => <div className="flex justify-between gap-3 py-1"><dt className="text-muted-foreground">{readText(k)}</dt><dd className="font-bold text-right">{readText(v)}</dd></div>;
  return <section className="surface" aria-label={readText("Reminder check")} data-testid="reminder-check">
    <div className="flex items-center justify-between gap-3"><h3 className="text-lg">{readText("Reminder check")}</h3><Button variant="ghost" size="sm" onClick={s.refresh}><RefreshCw />{readText("Check again")}</Button></div>
    <dl className="text-sm mt-2">
      {row('Running as', s.native === null ? 'Checking…' : s.native ? 'Phone app' : 'Web browser')}
      {row('Notification permission', PERMISSION_TEXT[s.permission])}
      {row('Reminders waiting on this phone', s.native ? (s.pending === null ? 'Could not be read' : String(s.pending)) : 'None (web reminders show only while open)')}
    </dl>
    {s.last && !s.last.ok && s.last.reason !== 'web' && <p className="text-sm mt-2 text-destructive" role="alert">{readText("Last reminder update failed: ")}{readText(s.last.message)} {readText("(")}{new Date(s.last.at).toLocaleString(locale)}{readText(")")}</p>}
    {s.last && s.last.ok && <p className="text-xs text-muted-foreground mt-2">{readText("Last reminder update: ")}{new Date(s.last.at).toLocaleString(locale)}</p>}
    {s.native && <div className="mt-3 border-t border-border pt-3">
      <Button variant="soft" className="w-full" onClick={async () => { const ok = await sendTestReminder(); setTest(ok ? 'sent' : 'failed'); s.refresh(); toast[ok ? 'success' : 'error'](readText(ok ? TEST_REMINDER_SENT : 'Reminders are off. You can allow notifications for HivesDaily in your phone settings.')); }}><Bell />{readText("Send a test reminder")}</Button>
      <p className="text-sm mt-2" role="status" data-testid="test-reminder-status">{readText(test === 'sent' ? TEST_REMINDER_SENT : test === 'failed' ? 'The test reminder could not be set. Allow notifications for HivesDaily in your phone settings, then try again.' : TEST_REMINDER_EXPECT)}</p>
    </div>}
  </section>;
}
