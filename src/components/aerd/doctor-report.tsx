import { useReadingLanguage } from './reading-language';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DISCLAIMER } from '@/lib/aerd-data';
import { today, type Profile } from '@/lib/aerd-store';
import { countsText, doctorReport, reactionText, reportSummary } from '@/lib/aerd-report';

export function DoctorReportView({ profile: p }: { profile: Profile }) {const {text:readText,number}=useReadingLanguage();
  const r = reportSummary(p); const tr = (x: string) => String(readText(x));
  const one = (x: number | null) => x === null ? '—' : number(x, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const stat = (label: string, value: string) => <div className="surface text-center p-3"><p className="text-2xl font-display font-extrabold text-primary">{readText(value)}</p><p className="text-xs text-muted-foreground mt-1">{readText(label)}</p></div>;
  return (
    <div className="stack min-w-0">
      <Button onClick={() => void doctorReport(p)}><Download />{readText("Save / Share PDF")}</Button>
      <div className="surface"><h3 className="text-lg">{p.name || readText('My profile')}</h3><p className="text-sm text-muted-foreground">{readText("Last 90 days · ")}{readText(today())}</p><p className="text-sm mt-2">{readText("Diagnosed: ")}{readText(p.year || 'Not recorded')}<br />{readText("Specialist: ")}{p.specialist || readText('Not recorded')}</p></div>
      <div className="grid grid-cols-2 gap-3">
        {stat(r.current.partial ? 'Weekly hive score so far (partial), last 7 days' : 'Weekly hive score (UAS7) /42, last 7 days', r.current.days ? String(r.current.score) : '—')}
        {stat('Check ins, last 90 days', String(r.checks.length))}
        {stat('Swelling days, last 90 days', String(r.swellingDays))}
        {stat('Throat or tongue swelling days, last 90 days', String(r.throatDays))}
        {stat('Avg hive activity /6, last 90 days', one(r.activity))}
        {stat('Avg sleep disturbed by itch /3, last 90 days', one(r.sleep))}
      </div>
      <Section title={readText("Weekly hive scores (UAS7), last 12 weeks")} empty={!r.weeks.length}>{r.weeks.map(w => <p key={w.from} className="text-sm py-1 border-b border-border last:border-0">{readText(w.text)}</p>)}</Section>
      <Section title={readText("Possible triggers ticked, last 90 days")} empty={!r.triggerCounts.length}><p className="text-sm">{countsText(r.triggerCounts, tr)}</p></Section>
      <Section title={readText("Swelling sites, last 90 days")} empty={!r.swellingSiteCounts.length}><p className="text-sm">{countsText(r.swellingSiteCounts, tr)}</p></Section>
      <Section title={readText("Monthly control checks, last 12 months")} empty={!r.controls.length}>{r.controls.map(c => <p key={c} className="text-sm">{readText(c)}</p>)}</Section>
      <Section title={readText("Flare ups, last 90 days")} empty={!r.flareRows.length}>{r.flareRows.map((f, i) => <Row key={`${f.date}-${i}`} main={f.date} sub={[f.items.map(tr).join(', '), f.note].filter(Boolean).join('; ') || tr('no details')} />)}</Section>
      <Section title={readText("Reactions, last 90 days")} empty={!r.reactions.length}>{r.reactions.map((x, i) => <p key={`${x.date}-${i}`} className="text-sm py-1 border-b border-border last:border-0 break-words">{reactionText(x, tr)}</p>)}</Section>
      <Section title={readText("Treatments")} empty={!r.treatments.length}>{r.treatments.map((t) => <div key={t.id} className="py-2 border-b border-border last:border-0 min-w-0"><p className="text-sm font-semibold break-words">{readText(t.name)}</p><p className="text-xs text-muted-foreground break-words">{t.scheduleParts.map(tr).join(' · ')}</p>{t.cycle && <p className="text-xs mt-1">{readText(t.cycle)}</p>}<p className="text-xs mt-1 break-words"><strong>{readText("Logs, last 90 days: ")}</strong>{readText(t.doses.join('; ') || 'None recorded')}</p><p className="text-xs mt-1 break-words"><strong>{readText("Side effect notes, last 90 days: ")}</strong>{readText(t.notes.join('; ') || 'None recorded')}</p></div>)}</Section>
      <p className="text-xs text-muted-foreground">{readText("Your own logs, in our own words. The weekly hive score adds up your daily hives and itch answers; it is not a diagnosis.")}</p>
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
