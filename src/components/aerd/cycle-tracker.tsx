import { askConfirm } from './confirm';
import { useReadingLanguage } from './reading-language';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cycleEnabled, endPeriod, startPeriod, today } from '@/lib/aerd-store';
import { useAerd } from './app-shell';

export function CycleTracker() {const {text:readText,locale,template,number}=useReadingLanguage();
  const { profile, update } = useAerd();
  const [date, setDate] = useState(today());
  if (!cycleEnabled(profile) || !profile) return null;
  const periods = [...profile.periods].sort((a,b) => b.start.localeCompare(a.start));
  const active = periods.find(p => !p.end);
  return <section className="surface mb-5">
    <h2 className="text-xl">{readText("Cycle tracking")}</h2>
    <p className="text-sm text-muted-foreground mt-2">{readText(active ? `Period started ${active.start}` : 'No current period recorded.')}</p>
    <label className="block text-sm mt-4">{readText("Period date")}<input aria-label={readText("Period date")} type="date" className="field mt-1" value={date} max={today()} min={active?.start} onChange={e => setDate(e.target.value)}/></label>
    <Button className="mt-3" disabled={!date || date > today() || Boolean(active && date < active.start) || Boolean(!active && periods.some(p => date <= (p.end || today())))} onClick={() => { update(p => active ? endPeriod(p,date) : startPeriod(p,date)); toast.success(readText(active ? 'Period end saved.' : 'Period start saved.')); }}>{readText(active ? 'Mark period ended' : 'Mark period started')}</Button>
    {periods.length > 0 && <div className="mt-4 space-y-2">{periods.map(p => <div key={p.id} className="flex items-center justify-between gap-3 text-sm border-t border-border pt-2"><span>{readText(p.start)} {readText("— ")}{readText(p.end || 'ongoing')}</span><Button variant="ghost" size="sm" onClick={async () => { if((await askConfirm(readText('Delete this period entry?'),{yes:readText('Delete'),no:readText('Cancel'),danger:true}))) update(v => ({...v, periods:v.periods.filter(x => x.id !== p.id)})); }}>{readText("Delete")}</Button></div>)}</div>}
  </section>;
}