import { CountryFacts } from './country-facts';
import { useCountry } from './country-context';
import { countryFacts } from '@/lib/aerd-countries';
import { useReadingLanguage } from './reading-language';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { contentById, researchEducation, researchResources, resourceLink } from '@/lib/aerd-research';
import { Source } from './app-shell';

export function ResearchTopics({ ids }: { ids?: string[] }) {const {text:readText}=useReadingLanguage();
  const records = ids ? ids.flatMap(id=>contentById.education[id] ? [contentById.education[id]] : []) : researchEducation;
  return <div className="grid sm:grid-cols-2 gap-4">{records.map(r => <article className="surface" key={r.id} data-record-id={r.id}>
    <span className="pill">{readText(r.evidence_type)}</span><h2 className="text-lg mt-3">{readText(r.title_plain)}</h2><p className="text-sm text-muted-foreground mt-3">{readText(r.summary_patient_friendly)}</p>
    {r.id==="edu-05" && <CountryFacts section="rhapsido"/>}
    <p className="text-xs text-muted-foreground mt-3">{readText("Evidence note: ")}{readText(r.limitations)}</p>
    {r.publication_or_update_date !== null && <p className="text-xs text-muted-foreground mt-3">{readText("Published / updated: ")}{readText(r.publication_or_update_date)}</p>}
    <p className="font-bold text-sm text-primary mt-3">{readText("Discuss care decisions with your care team.")}</p><Source label={readText(r.source_name)} url={r.source_url}/>
  </article>)}</div>;
}

export function CommunityResources({ doctors = false }: { doctors?: boolean }) {const {text:readText}=useReadingLanguage();
  const country=useCountry();
  if(doctors&&countryFacts(country))return <CountryFacts section="doctor"/>;
  const records=doctors?researchResources.filter(r=>r.id==='res-01'):researchResources;
  return <section className="mt-6"><h2 className="text-xl mb-4">{readText(doctors ? 'Find a Doctor' : 'Community & resources')}</h2>
    {doctors&&<p className="text-sm text-muted-foreground mb-4">{readText("Start with your GP or family doctor, who can refer you to a dermatologist or an allergy and immunology specialist. Choose your country in Settings to see the local route.")}</p>}
    <div className="stack">{records.map(r => {
    const url=resourceLink(r);
    return <article key={r.id} data-record-id={r.id} className="border-b border-border pb-4"><h3>{readText(r.name)}</h3><p className="text-sm text-muted-foreground mt-2">{readText(r.what_it_is)}</p>
      {url && <Button asChild variant="outline" className="mt-3"><a href={url} target="_blank" rel="noreferrer">{readText('Open resource')}<ArrowUpRight /></a></Button>}
    </article>;
  })}</div></section>;
}
