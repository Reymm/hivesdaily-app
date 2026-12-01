import { useReadingLanguage } from './reading-language';
import { Button } from '@/components/ui/button';
import type { Treatment } from '@/lib/aerd-store';
import { changeSchedule, type SchedulePatch } from '@/lib/aerd-treatments';
import { useAerd } from './app-shell';

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const KINDS = ['Pill', 'Injection', 'Course', 'Custom'];

/** Change a treatment's schedule in place. Logged doses and notes stay exactly as they are (M15). */
export function ScheduleEditor({ t }: { t: Treatment }) {
  const { text: readText } = useReadingLanguage();
  const { update } = useAerd();
  const apply = (patch: SchedulePatch) => update(p => ({ ...p, treatments: p.treatments.map(m => m.id === t.id ? changeSchedule(m, patch) : m) }));
  const scheduleValue = t.weekdays?.length ? 'weekdays' : String(t.days);
  return <div className="space-y-3" data-testid="schedule-editor">
    <p className="font-bold">{readText("Schedule")}</p>
    <label className="block">{readText("How often")}<select className="field mt-1" aria-label={readText(`Schedule for ${t.name}`)} value={scheduleValue} onChange={e => { const v = e.target.value; apply(v === 'weekdays' ? { days: 1, weekdays: t.weekdays?.length ? t.weekdays : [1, 3, 5] } : { days: Number(v), weekdays: undefined }); }}>
      <option value="1">{readText("Daily")}</option><option value="weekdays">{readText("On set days of the week")}</option><option value="2">{readText("Every 2 days")}</option><option value="7">{readText("Weekly")}</option><option value="14">{readText("Every 2 weeks")}</option><option value="28">{readText("Every 4 weeks")}</option><option value="0">{readText("Use log only")}</option>
      {!['0', '1', '2', '7', '14', '28', 'weekdays'].includes(scheduleValue) && <option value={scheduleValue}>{readText(`Every ${t.days} days`)}</option>}
    </select></label>
    {t.days === 1 && !t.weekdays?.length && <label className="block">{readText("Times a day")}<select className="field mt-1" aria-label={readText(`Times a day for ${t.name}`)} value={t.perDay ?? 1} onChange={e => apply({ perDay: Number(e.target.value) })}>{[1, 2, 3, 4].map(n => <option key={n} value={n}>{readText(n)}</option>)}</select></label>}
    {Boolean(t.weekdays?.length) && <div className="choice-grid" role="group" aria-label={readText("Days of the week")}>{WEEKDAY_SHORT.map((d, i) => { const on = Boolean(t.weekdays?.includes(i)); return <Button key={d} type="button" variant={on ? 'soft' : 'outline'} aria-pressed={on} onClick={() => { const w = t.weekdays ?? []; apply({ weekdays: on ? (w.length > 1 ? w.filter(x => x !== i) : w) : [...w, i].sort() }); }}>{readText(d)}</Button>; })}</div>}
    {t.days > 0 && <label className="flex gap-3 items-center"><input type="checkbox" checked={Boolean(t.cycle)} onChange={e => apply({ cycle: e.target.checked ? { on: 28, off: 28, start: t.started || t.next } : undefined })} />{readText("Taken in on and off cycles")}</label>}
    {t.cycle && <div className="grid grid-cols-2 gap-3"><label className="block">{readText("Days on")}<input className="field mt-1" aria-label={readText("Days on")} type="number" min="1" max="365" value={t.cycle.on} onChange={e => { const on = Number(e.target.value); if (on >= 1 && t.cycle) apply({ cycle: { ...t.cycle, on } }); }} /></label><label className="block">{readText("Days off")}<input className="field mt-1" aria-label={readText("Days off")} type="number" min="0" max="365" value={t.cycle.off} onChange={e => { const off = Number(e.target.value); if (off >= 0 && t.cycle) apply({ cycle: { ...t.cycle, off } }); }} /></label></div>}
    <label className="block">{readText("Kind")}<select className="field mt-1" aria-label={readText(`Kind of treatment for ${t.name}`)} value={KINDS.includes(t.kind) ? t.kind : 'Custom'} onChange={e => apply({ kind: e.target.value })}>{KINDS.map(k => <option key={k} value={k}>{readText(k)}</option>)}</select></label>
    <p className="fine-print text-muted-foreground">{readText("Changing the schedule keeps every logged dose and note. Match it to your prescription.")}</p>
  </div>;
}
