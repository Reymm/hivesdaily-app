// Community chart card on Home (audit of 12 December 2026: AERDaily template parity). Sample numbers only until the
// first real chart. "Count my logs in" opens this app's own research sharing settings, so the consent words stay the
// ones already approved for this app; nothing is shared from this card.
import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { consentCurrent } from '@/lib/aerd-consent';
import { countryResearchAllowed } from '@/lib/aerd-countries';
import { useAerd } from './app-shell';
import { useReadingLanguage } from './reading-language';

export const COMMUNITY_EXAMPLE: readonly (readonly [string, number])[] = [['Heat', 1.4], ['Stress', 1.1], ['Alcohol', 0.9], ['Pressure on the skin', 0.7], ['Tight clothing', 0.5]];
const COMMUNITY_MAX = Math.max(...COMMUNITY_EXAMPLE.map(([, v]) => v));

export function CommunityChartCard() {
  const { text: readText, number } = useReadingLanguage();
  const { store, profile, open } = useAerd();
  const counted = consentCurrent(store);
  const canAsk = Boolean(store) && countryResearchAllowed(profile);
  return <section className="surface mt-6" data-testid="community-chart" aria-labelledby="community-chart-title">
    <div className="flex items-start justify-between gap-3"><p className="eyebrow">{readText('COMMUNITY CHART')}</p><span className="pill shrink-0" style={{ background: 'var(--teal-soft, var(--accent))' }}>{readText('Example')}</span></div>
    <h2 id="community-chart-title" className="text-xl mt-2">{readText('What our logs could show, together')}</h2>
    <p className="text-muted-foreground mt-3">{readText('When people who choose to share keep logging, HivesDaily can turn everyone’s check-ins into one simple chart for all of us. No names. Just patterns.')}</p>
    <figure className="rounded-2xl border border-dashed border-border p-4 mt-4">
      <figcaption><h3 className="font-bold">{readText('Hives and itch the day after a trigger')}</h3><p className="text-sm text-muted-foreground mt-1">{readText('Points higher than an ordinary day, on the 0 to 6 daily score')}</p></figcaption>
      <ul className="mt-4 space-y-3">{COMMUNITY_EXAMPLE.map(([label, v]) => <li key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-3 text-sm"><span>{readText(label)}</span><span aria-hidden="true" className="h-3 rounded-full bg-muted overflow-hidden"><span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round(v / COMMUNITY_MAX * 90)}%` }} /></span><strong className="tabular-nums">{number(v, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'always' })}</strong></li>)}</ul>
    </figure>
    <p className="fine-print text-muted-foreground mt-3 flex gap-2"><Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" /><span>{readText('Example with sample numbers, not real logs. Our first real chart appears once enough of us are logging.')}</span></p>
    {counted
      ? <p className="text-sm font-bold text-primary mt-4" data-testid="community-counted">{readText('You’re counted. Every check-in you log adds to our first real chart.')}</p>
      : canAsk ? <div className="mt-4"><Button variant="outline" size="lg" className="w-full" onClick={() => open('research-settings')}>{readText('Count my logs in')}</Button><p className="fine-print text-center text-muted-foreground mt-2">{readText('Your choice. You can stop any time in Settings.')}</p></div> : null}
  </section>;
}
