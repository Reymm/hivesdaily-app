import { useReadingLanguage } from './reading-language';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DISCLAIMER } from '@/lib/aerd-data';
import { today, type Profile } from '@/lib/aerd-store';
import { doctorReport, reportSummary } from '@/lib/aerd-report';

export function DoctorReportView({ profile: p }: { profile: Profile }) {const {text:readText,number}=useReadingLanguage();
  const r = reportSummary(p);
  const one = (x: number | null) => x === null ? '—' : number(x, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const stat = (label: string, value: string) => <div className="surface text-center p-3"><p className="text-2xl font-display font-extrabold text-primary">{readText(value)}</p><p className="text-xs text-muted-foreground mt-1">{readText(label)}</p></div>;
  return (
    <div className="stack min-w-0">
      <Button onClick={() => void doctorReport(p)}><Download />{readText("Save / Share PDF")}</Button>
      <div className="surface"><h3 className="text-lg">{p.name || 'My profile'}</h3><p className="text-sm text-muted-foreground">{readText("Last 90 days · ")}{readText(today())}</p><p className="text-sm mt-2">{readText("Diagnosed: ")}{readText(p.year || 'Not recorded')}<br />{readText("Specialist: ")}{p.specialist || 'Not recorded'}</p></div>
      <div className="grid grid-cols-2 gap-3">
        {stat('Flare ups, last 12 months', String(r.flareCount))}
        {stat('Flare up watch alerts, 90 days', String(r.watchAlerts))}
        {stat('Check ins', String(r.checks.length))}
        {stat('Monthly symptom score /100', r.monthly === null ? '—' : String(r.monthly))}
        {r.symptoms.slice(0, 4).map(s => <div key={s.label}>{stat(`Avg ${s.label.toLowerCase()} /${s.max}`, one(s.average))}</div>)}
      </div>
      <p className="text-xs text-muted-foreground">{readText("Our own personal tracking score from your logs, higher means better. Not a clinical questionnaire.")}</p>
      <Section title={readText("Flare ups")} empty={!r.flares.length}>{r.flares.map(f => <Row key={f} main={f.split(':')[0]!} sub={f.slice(f.indexOf(':') + 2)} />)}</Section>
      <Section title={readText("Airway clearance")} empty={false}><p className="text-sm">{readText(r.clearance)}</p></Section>
      <Section title={readText("Antibiotics")} empty={false}><p className="text-sm">{readText(r.antibiotics)}</p></Section>
      <Section title={readText("Treatments")} empty={!r.treatments.length}>{r.treatments.map((t) => <div key={t.id} className="py-2 border-b border-border last:border-0 min-w-0"><p className="text-sm font-semibold break-words">{readText(t.name)}</p><p className="text-xs text-muted-foreground break-words">{readText(t.schedule)}</p>{t.cycle && <p className="text-xs mt-1">{readText(t.cycle)}</p>}<p className="text-xs mt-1 break-words"><strong>{readText("Logs: ")}</strong>{readText(t.doses.join('; ') || 'None recorded')}</p><p className="text-xs mt-1 break-words"><strong>{readText("Side effect notes: ")}</strong>{readText(t.notes.join('; ') || 'None recorded')}</p></div>)}</Section>
      <p className="text-xs text-muted-foreground">{readText(DISCLAIMER)}</p>
    </div>
  );
}
function Section({ title, empty, children }: { title: string; empty: boolean; children: React.ReactNode }) {const {text:readText}=useReadingLanguage();
  return <section className="surface min-w-0"><h3 className="text-base mb-2">{readText(title)}</h3>{empty ? <p className="text-sm text-muted-foreground">{readText("None recorded")}</p> : children}</section>;
}
function Row({ main, sub }: { main: string; sub: string }) {
  return <div className="py-2 border-b border-border last:border-0 min-w-0"><p className="text-sm font-semibold break-words">{main}</p><p className="text-xs text-muted-foreground break-words">{sub}</p></div>;
}
