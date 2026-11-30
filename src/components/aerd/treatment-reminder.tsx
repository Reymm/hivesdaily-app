import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { askNativePermission, isNativeApp, nativePermissionState } from '@/lib/aerd-reminders';
import type { Treatment } from '@/lib/aerd-store';
import { useAerd } from './app-shell';
import { useReadingLanguage } from './reading-language';

export function TreatmentReminder({ treatment: t }: { treatment: Treatment }) {
  const { text:readText } = useReadingLanguage();
  const { update } = useAerd();
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    let live = true;
    if (t.reminder) { void nativePermissionState().then(s => { if (live) setDenied(s === 'denied'); }); }
    else setDenied(false);
    return () => { live = false; };
  }, [t.reminder]);
  async function toggle(on: boolean) {
    update(p => ({...p, treatments: p.treatments.map(m => m.id === t.id ? {...m, reminder: on} : m)}));
    if (!on) { setDenied(false); return; }
    try {
      if (await isNativeApp()) {
        const granted = await askNativePermission();
        if (granted) { setDenied(false); return; }
        const state = await nativePermissionState();
        if (state === 'denied') setDenied(true);
        else toast.error(readText('Reminders did not answer. Try again, or check BroncDaily under Notifications in your phone Settings.'));
      }
    } catch { toast.error(readText('Reminders did not answer. Try again, or check BroncDaily under Notifications in your phone Settings.')); }
  }
  return <div className="mt-4 border-t border-border pt-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="flex items-center gap-3 text-sm font-bold"><Switch aria-label={`Reminder for ${t.name}`} checked={t.reminder} disabled={t.days <= 0} onCheckedChange={on => void toggle(on)}/>{readText("Reminder")}</label>
      <label className="flex items-center gap-2 text-sm">{readText("Time")}<input aria-label={`Reminder time for ${t.name}`} type="time" className="field w-32" disabled={t.days <= 0} value={t.time} onChange={e => { const time = e.target.value; if(time) update(p => ({...p, treatments: p.treatments.map(m => m.id === t.id ? {...m, time} : m)})); }}/></label>
    </div>
    {t.reminder && denied && <p className="text-sm mt-3">{readText("Reminder set, but notifications are off for BroncDaily in your phone Settings")}</p>}
  </div>;
}