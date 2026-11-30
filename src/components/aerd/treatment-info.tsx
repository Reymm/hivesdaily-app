import { useReadingLanguage } from './reading-language';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight, Bell, CalendarDays, Check, Droplets, Pill, Plus, Wind, Dumbbell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { CLEARANCE_METHODS, SOURCES } from '@/lib/aerd-data';
import { daysUntil, id, today, type Treatment } from '@/lib/aerd-store';
import { askNativePermission, isNativeApp, nativePermissionState } from '@/lib/aerd-reminders';
import { cyclePosition, dueList, infoFor, ownInfo, TREATMENT_INFO, type TreatmentInfo } from '@/lib/aerd-treatments';
import { Field, Source, useAerd } from './app-shell';
import { CountryFacts } from './country-facts';

/** Icon by treatment kind: pill, inhaler, nebuliser. */
export function TreatmentIcon({ t, size = 22 }: { t: Pick<Treatment, 'kind' | 'name'>; size?: number }) {
  if (t.kind === 'Pill') return <Pill size={size} aria-hidden />;
  if (t.kind === 'Inhaler') return <Wind size={size} aria-hidden />;
  if (t.kind === 'Nebuliser') return <Droplets size={size} aria-hidden />;
  return <Bell size={size} aria-hidden />;
}

export function InfoBlock({ info, heading = true }: { info: TreatmentInfo; heading?: boolean }) {const {text:readText}=useReadingLanguage();
  return <div className="text-sm space-y-2">
    {heading && <h3 className="text-base">{readText(info.brand)}</h3>}
    <p>{readText(info.summary)}</p>
    {info.giving && <p><strong>{readText("How it is taken: ")}</strong>{readText(info.giving)}</p>}
    {info.missed && <p><strong>{readText("Missed dose: ")}</strong>{readText(info.missed)}</p>}
    {info.notes?.map(n => <p key={n}>{readText(n)}</p>)}
    {info.warnings.length > 0 && <div><strong>{readText("What to watch for and tell your care team:")}</strong><ul className="list-disc pl-5 mt-1">{info.warnings.map(w => <li key={w}>{readText(w)}</li>)}</ul></div>}
    {info.key === 'brinsupri' && <CountryFacts section="brinsupri" />}
    <p className="text-xs text-muted-foreground">{readText("Plain language summary. Confirm your own instructions with your doctor or pharmacist.")}</p>
    <Source label={readText(info.source.label)} url={info.source.url} />
  </div>;
}

/** Tailored notes on a treatment card in Meds: cycle day, side effect notes, and the plain information card. */
export function TreatmentCardNotes({ t }: { t: Treatment }) {const {text:readText}=useReadingLanguage();
  const { update } = useAerd();
  const info = infoFor(t.name);
  const pos = cyclePosition(t);
  const [note, setNote] = useState('');
  return <div className="mt-3 space-y-2">
    {pos && <p className="text-sm font-bold text-primary" role="status">{readText(pos.phase === 'on' ? `On cycle: day ${pos.day} of ${pos.length}` : `Off cycle: day ${pos.day} of ${pos.length}`)}</p>}
    {t.cycle && <p className="text-xs text-muted-foreground">{readText("Cycle preset, not a prescription. Follow the cycle on your own prescription and patient leaflet.")}</p>}
    <details className="text-sm"><summary className="cursor-pointer font-bold text-primary">{readText("Side effect notes (")}{readText(t.notes.length)}{readText(")")}</summary>
      <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); const text = note.trim(); if (!text) return; update(p => ({ ...p, treatments: p.treatments.map(m => m.id === t.id ? { ...m, notes: [...m.notes, { id: id(), date: today(), text }] } : m) })); setNote(''); toast.success(readText('Note saved.')); }}>
        <input className="field" aria-label={readText(`Side effect note for ${t.name}`)} value={note} onChange={e => setNote(e.target.value)} placeholder={readText("What did you notice today?")} />
        <Button type="submit" variant="soft" size="icon" aria-label={readText("Save note")}><Check /></Button>
      </form>
      <ul className="mt-2 space-y-1">{[...t.notes].sort((a, b) => b.date.localeCompare(a.date)).map(n => <li key={n.id}><span className="text-muted-foreground">{readText(n.date)}</span> {n.text}</li>)}</ul>
      <p className="text-xs text-muted-foreground mt-2">{readText("For your own record. Tell your prescriber about side effects; never stop or change a medicine on your own.")}</p>
    </details>
    {info && <details className="text-sm"><summary className="cursor-pointer font-bold text-primary">{readText("About ")}{readText(info.brand)}</summary><div className="mt-3"><InfoBlock info={info} heading={false} /></div></details>}
  </div>;
}

/** Clearance reminders use the same fixed reminder behaviour as treatments: save first, ask second. */
export function ClearanceReminder() {const {text:readText}=useReadingLanguage();
  const { profile, update } = useAerd();
  const [denied, setDenied] = useState(false);
  const plan = profile?.clearance;
  useEffect(() => { let live = true; if (plan?.reminder) { void nativePermissionState().then(s => { if (live) setDenied(s === 'denied'); }); } else setDenied(false); return () => { live = false; }; }, [plan?.reminder]);
  if (!plan) return null;
  async function toggle(on: boolean) {
    update(p => ({ ...p, clearance: { ...p.clearance, reminder: on } }));
    if (!on) { setDenied(false); return; }
    try {
      if (await isNativeApp()) {
        const granted = await askNativePermission();
        if (granted) { setDenied(false); return; }
        const state = await nativePermissionState();
        if (state === 'denied') setDenied(true);
        else toast.error(readText('Reminders did not answer. Try again, or check HivesDaily under Notifications in your phone Settings.'));
      }
    } catch { toast.error(readText('Reminders did not answer. Try again, or check HivesDaily under Notifications in your phone Settings.')); }
  }
  const times = Array.from({ length: plan.timesPerDay }, (_, i) => plan.times[i] ?? (i === 0 ? '08:00' : i === 1 ? '20:00' : '14:00'));
  return <div className="mt-4 border-t border-border pt-4">
    <label className="flex items-center gap-3 text-sm font-bold"><Switch aria-label={readText("Reminder for airway clearance")} checked={plan.reminder} disabled={plan.timesPerDay <= 0} onCheckedChange={on => void toggle(on)} />{readText("Clearance reminders")}</label>
    <div className="flex flex-wrap gap-3 mt-3">{times.map((time, i) => <label key={i} className="flex items-center gap-2 text-sm">{readText(`Session ${i + 1}`)}<input aria-label={readText(`Clearance reminder time ${i + 1}`)} type="time" className="field w-32" value={time} onChange={e => { const v = e.target.value; if (v) update(p => { const next = [...times]; next[i] = v; return { ...p, clearance: { ...p.clearance, times: next } }; }); }} /></label>)}</div>
    {plan.reminder && denied && <p className="text-sm mt-3">{readText("Reminder set, but notifications are off for HivesDaily in your phone Settings")}</p>}
  </div>;
}

/** Meds: the airway clearance plan, beside the pills. The done tick feeds check in field 7. */
export function ClearancePlanCard() {const {text:readText}=useReadingLanguage();
  const { profile, update } = useAerd();
  if (!profile) return null;
  const plan = profile.clearance;
  const done = plan.doneOn[today()] ?? 0;
  const set = (c: Partial<typeof plan>) => update(p => ({ ...p, clearance: { ...p.clearance, ...c } }));
  function tick() {
    const n = Math.min(done + 1, 3);
    update(p => {
      const checks = p.checks.map(c => c.date === today() ? { ...c, values: c.values.map((v, i) => i === 6 ? Math.max(v, n) : v) } : c);
      return { ...p, checks, clearance: { ...p.clearance, doneOn: { ...p.clearance.doneOn, [today()]: n } } };
    });
    toast.success(readText(n >= plan.timesPerDay ? 'Clearance done for today. That is a win.' : 'Session logged.'));
  }
  return <section className="surface">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4"><div className="flex min-w-0 gap-3"><div className="icon-bubble"><Dumbbell aria-hidden /></div><div className="min-w-0"><h2 className="text-lg">{readText("Airway clearance plan")}</h2><p className="text-sm text-muted-foreground mt-1">{readText(`${done} of ${plan.timesPerDay} sessions done today`)}</p></div></div>
      <Button variant="soft" size="icon" aria-label={readText("Mark a clearance session done")} title={readText("Session done")} onClick={tick}><Check /></Button></div>
    <div className="grid sm:grid-cols-3 gap-3 mt-4">
      <Field label={readText("Method")}><select aria-label={readText("Clearance method")} className="field" value={plan.method} onChange={e => set({ method: e.target.value })}><option value="">{readText("Not set yet")}</option>{CLEARANCE_METHODS.map(m => <option key={m} value={m}>{readText(m)}</option>)}</select></Field>
      <Field label={readText("Times per day")}><select aria-label={readText("Clearance times per day")} className="field" value={plan.timesPerDay} onChange={e => set({ timesPerDay: Number(e.target.value) })}>{[1, 2, 3].map(n => <option key={n} value={n}>{readText(n)}</option>)}</select></Field>
      <Field label={readText("Minutes per session")}><input aria-label={readText("Minutes per session")} className="field" type="number" min="0" max="120" value={plan.minutes} onChange={e => { const n = Number(e.target.value); if (n >= 0 && n <= 120) set({ minutes: n }); }} /></Field>
    </div>
    <ClearanceReminder />
    <p className="text-xs text-muted-foreground mt-3">{readText("Usually 15 to 30 minutes, 2 or 3 times a day, using a method a respiratory physiotherapist taught you.")}</p>
    <Source label={readText("BMJ Best Practice summary of BTS guidance")} url={SOURCES.bmj} />
  </section>;
}

/** Learn > Treatments: the person's own cards first, then the rest of the shelf. */
export function LearnTreatments({ children }: { children: React.ReactNode }) {const {text:readText}=useReadingLanguage();
  const { profile } = useAerd();
  const own = ownInfo(profile?.treatments ?? []);
  const others = Object.values(TREATMENT_INFO).filter(i => !own.some(o => o.key === i.key));
  return <div className="stack">
    {own.map(i => <section className="surface" key={i.key}><p className="eyebrow mb-2">{readText("YOUR TREATMENT")}</p><InfoBlock info={i} /></section>)}
    {children}
    <section className="surface"><h2 className="text-lg">{readText("The treatment shelf")}</h2><div className="mt-3 space-y-3">{others.map(i => <details key={i.key}><summary className="cursor-pointer font-bold text-primary">{readText(i.brand)}</summary><div className="mt-3"><InfoBlock info={i} heading={false} /></div></details>)}</div></section>
  </div>;
}

function label(date: string) {
  const d = daysUntil(date);
  return d < 0 ? 'Overdue' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`;
}
/** Home: everything due today, then each treatment's next upcoming date. */
export function DueList() {const {text:readText,locale}=useReadingLanguage();
  const { profile, open } = useAerd();
  const items = dueList(profile?.treatments ?? []);
  const plan = profile?.clearance;
  const done = plan?.doneOn[today()] ?? 0;
  const clearanceRow = plan && plan.timesPerDay > 0 ? <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 items-center"><div className={`icon-bubble ${done >= plan.timesPerDay ? 'sky' : ''}`}><Dumbbell size={18} aria-hidden /></div><div className="min-w-0"><p className="font-bold truncate">{readText("Airway clearance")}</p><p className="text-xs text-muted-foreground">{readText(`${done} of ${plan.timesPerDay} today`)}</p></div><span className={`text-sm font-bold shrink-0 ${done >= plan.timesPerDay ? 'text-primary' : 'text-coral'}`}>{readText(done >= plan.timesPerDay ? 'Done' : 'Today')}</span></li> : null;
  if (!items.length) return <section className="surface flex flex-col justify-between"><div className="flex gap-3 items-center mb-5"><div className="icon-bubble sky"><CalendarDays size={22} /></div><div><div className="text-xs text-muted-foreground font-bold">{readText("YOUR TREATMENTS")}</div><h2 className="text-lg mt-1">{readText("Your routine starts here")}</h2></div></div>{clearanceRow && <ul className="mb-4">{clearanceRow}</ul>}<p className="text-sm text-muted-foreground">{readText("Add the treatments you already take. Keep your next dose and your history together.")}</p><Button variant="outline" className="mt-5 rounded-xl" onClick={() => open('treatment')}><Plus />{readText("Add my treatment")}</Button></section>;
  return <section className="surface flex flex-col"><div className="text-xs text-muted-foreground font-bold mb-3">{readText("YOUR TREATMENTS · DUE AND NEXT")}</div>
    <ul className="space-y-2" aria-label={readText("Treatments due")}>{clearanceRow}{items.map(({ treatment: t, date, due }) => <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 items-center"><div className={`icon-bubble ${due ? '' : 'sky'}`}><TreatmentIcon t={t} size={18} /></div><div className="min-w-0"><p className="font-bold truncate">{readText(t.name.split(' (')[0])}</p><p className="text-xs text-muted-foreground">{readText(new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' }))}</p></div><span className={`text-sm font-bold shrink-0 ${due ? 'text-coral' : 'text-primary'}`}>{readText(label(date))}</span></li>)}</ul>
    <Button variant="outline" className="mt-5 rounded-xl" onClick={() => open('dose')}>{readText("Log treatment")}<ArrowRight /></Button></section>;
}
