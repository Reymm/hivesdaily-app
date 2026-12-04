import { useReadingLanguage } from './reading-language';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight, Bell, CalendarDays, Check, Pill, Plus, Syringe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { daysUntil, id, today, type Treatment } from '@/lib/aerd-store';
import { askNativePermission, isNativeApp, nativePermissionState } from '@/lib/aerd-reminders';
import { cyclePosition, doseTimes, dosesOn, dosesPerDay, dueList, infoFor, nextSlot, ownInfo, TREATMENT_INFO, type TreatmentInfo } from '@/lib/aerd-treatments';
import { Field, Source, useAerd } from './app-shell';
import { CountryFacts } from './country-facts';

/** Icon by treatment kind: pill, injection, steroid course. */
export function TreatmentIcon({ t, size = 22 }: { t: Pick<Treatment, 'kind' | 'name'>; size?: number }) {
  if (t.kind === 'Pill') return <Pill size={size} aria-hidden />;
  if (t.kind === 'Injection') return <Syringe size={size} aria-hidden />;
  if (t.kind === 'Course') return <CalendarDays size={size} aria-hidden />;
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
    {(info.key === 'xolair' || info.key === 'dupixent' || info.key === 'rhapsido') && <CountryFacts section={info.key} />}
    <p className="text-xs text-muted-foreground">{readText("Plain language summary. Confirm your own instructions with your doctor or pharmacist.")}</p>
    <Source label={readText(info.source.label)} url={info.source.url} />
  </div>;
}

/** Tailored notes on a treatment card in Meds: cycle day, side effect notes, and the plain information card. */
/** Card block 1 extra: where a cycle treatment is today, in grey under the schedule. */
export function TreatmentCycleNote({ t }: { t: Treatment }) {const {text:readText}=useReadingLanguage();
  const pos = cyclePosition(t);
  if (!t.cycle) return null;
  return <>
    {pos && <p className="text-sm font-bold text-primary mt-1" role="status">{readText(pos.phase === 'on' ? `On cycle: day ${pos.day} of ${pos.length}` : `Off cycle: day ${pos.day} of ${pos.length}`)}</p>}
    <p className="text-xs text-muted-foreground mt-1">{readText("Cycle preset, not a prescription. Follow the cycle on your own prescription and patient leaflet.")}</p>
  </>;
}

/** Card block 4: About this treatment, then the person's own side effect notes. */
export function TreatmentCardNotes({ t }: { t: Treatment }) {const {text:readText}=useReadingLanguage();
  const { update } = useAerd();
  const info = infoFor(t.name);
  const [note, setNote] = useState('');
  return <div className="mt-4 border-t border-border pt-4 space-y-3" data-testid="card-about">
    {info && <details className="text-sm"><summary className="cursor-pointer font-bold text-primary">{readText("About ")}{readText(info.brand)}</summary><div className="mt-3"><InfoBlock info={info} heading={false} /></div></details>}
    <details className="text-sm"><summary className="cursor-pointer font-bold text-primary">{readText("Side effect notes (")}{readText(t.notes.length)}{readText(")")}</summary>
      <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); const text = note.trim(); if (!text) return; update(p => ({ ...p, treatments: p.treatments.map(m => m.id === t.id ? { ...m, notes: [...m.notes, { id: id(), date: today(), text }] } : m) })); setNote(''); toast.success(readText('Note saved.')); }}>
        <input className="field" aria-label={readText(`Side effect note for ${t.name}`)} value={note} onChange={e => setNote(e.target.value)} placeholder={readText("What did you notice today?")} />
        <Button type="submit" variant="soft" size="icon" className="size-11 shrink-0" aria-label={readText("Save note")}><Check /></Button>
      </form>
      <ul className="mt-2 space-y-1">{[...t.notes].sort((a, b) => b.date.localeCompare(a.date)).map(n => <li key={n.id}><span className="text-muted-foreground">{readText(n.date)}</span> {n.text}</li>)}</ul>
      <p className="fine-print text-muted-foreground mt-2">{readText("For your own record. Tell your prescriber about side effects; never stop or change a medicine on your own.")}</p>
    </details>
  </div>;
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

/** Day label in English, or via the screen's template so 'In 6 days' is translated whole (AERDaily QA 14). */
function label(date: string, t: (parts: readonly string[], values: readonly unknown[]) => string = (p, v) => `${p[0]}${String(v[0])}${p[1]}`) {
  const d = daysUntil(date);
  return d < 0 ? 'Overdue' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : t(['In ', ' days'], [d]);
}
/** Home: everything due today, then each treatment's next upcoming date. */
export function DueList() {const {text:readText,locale,template}=useReadingLanguage();
  const { profile, open } = useAerd();
  const items = dueList(profile?.treatments ?? []);
  if (!items.length) return <section className="surface flex flex-col justify-between"><div className="flex gap-3 items-center mb-5"><div className="icon-bubble sky"><CalendarDays size={22} /></div><div><div className="text-xs text-muted-foreground font-bold">{readText("YOUR TREATMENTS")}</div><h2 className="text-lg mt-1">{readText("Your routine starts here")}</h2></div></div><p className="text-sm text-muted-foreground">{readText("Add the treatments you already take. Keep your next dose and your history together.")}</p><Button variant="outline" className="mt-5 rounded-xl" onClick={() => open('treatment')}><Plus />{readText("Add my treatment")}</Button></section>;
  return <section className="surface flex flex-col"><div className="text-xs text-muted-foreground font-bold mb-3">{readText("YOUR TREATMENTS · DUE AND NEXT")}</div>
    <ul className="space-y-2" aria-label={readText("Treatments due")}>{items.map(({ treatment: t, date, due }) => <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 items-center"><div className={`icon-bubble ${due ? '' : 'sky'}`}><TreatmentIcon t={t} size={18} /></div><div className="min-w-0"><p className="font-bold truncate">{readText(t.name.split(' (')[0])}</p><p className="text-xs text-muted-foreground">{readText(new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' }))}{due && dosesPerDay(t) > 1 && date === today() ? <>{' · '}{readText(`Dose ${dosesOn(t, date) + 1} of ${dosesPerDay(t)}`)}{' · '}{doseTimes(t)[nextSlot(t, date) ?? 0]}</> : null}</p></div><span className={`text-sm font-bold shrink-0 ${due ? 'text-coral' : 'text-primary'}`}>{readText(label(date,template))}</span></li>)}</ul>
    <Button variant="outline" className="mt-5 rounded-xl" onClick={() => open(`dose:${items[0]!.treatment.id}`)}>{readText("Log treatment")}<ArrowRight /></Button></section>;
}
