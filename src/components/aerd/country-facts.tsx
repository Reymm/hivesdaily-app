import { countryFacts, COUNTRIES, countryResearchAllowed, researchGated, type ResearchAgeBand } from '@/lib/aerd-countries';
import { useCountry } from './country-context';
import { useReadingLanguage } from './reading-language';
import { useAerd } from './app-shell';

export function CountryFacts({ section = 'all' }: { section?: 'all' | 'emergency' | 'medicine' | 'doctor' | 'consent' | 'xolair' | 'dupixent' | 'rhapsido' }) {
  const country = useCountry();
  const facts = countryFacts(country);
  const { text, template } = useReadingLanguage();
  if (!facts) return null;
  const name = COUNTRIES.find(item => item.code === country)?.name ?? '';
  const rows: [string, string | undefined][] = section === 'doctor' ? [['Find a doctor', facts.doctor], ['Seeing a hives specialist', facts.care]]
    : section === 'emergency' ? [['Emergency', facts.emergency], ['Crisis support', facts.crisis], ['Poison', facts.poison]]
    : section === 'medicine' ? [['Xolair (omalizumab)', facts.xolair], ['Dupixent (dupilumab)', facts.dupixent], ['Rhapsido (remibrutinib)', facts.rhapsido], ['Medicine names', facts.names]]
    : section === 'xolair' ? [['Xolair in ' + name, facts.xolair]]
    : section === 'dupixent' ? [['Dupixent in ' + name, facts.dupixent]]
    : section === 'rhapsido' ? [['Rhapsido in ' + name, facts.rhapsido]]
    : section === 'consent' ? [['Consent', facts.consent]]
    : [['Emergency', facts.emergency], ['Crisis support', facts.crisis], ['Poison', facts.poison], ['Xolair (omalizumab)', facts.xolair], ['Dupixent (dupilumab)', facts.dupixent], ['Rhapsido (remibrutinib)', facts.rhapsido], ['Medicine names', facts.names], ['Find a doctor', facts.doctor], ['Seeing a hives specialist', facts.care], ['Consent', facts.consent]];
  const medicineLink = (label: string) => /Rhapsido|Dupixent|Xolair|remibrutinib|MHRA|FDA|TGA|Health Canada|European Commission/.test(label);
  if (section === 'emergency') return <section className="surface emergency-facts" aria-label={template(['',' facts'],[text(name)])}>
    <p className="eyebrow">{text(name)}</p>
    <dl className="emergency-facts-list">{rows.map(([label, value]) => value ? <div key={label}><dt>{text(label)}</dt><dd>{text(value)}</dd></div> : null)}</dl>
  </section>;
  return <section className="stack border-t border-border pt-4" aria-label={`${name} facts`}>
    {!['xolair', 'dupixent', 'rhapsido'].includes(section) && <h3 className="text-lg">{text(name)}</h3>}
    {rows.map(([label, value]) => value ? <div key={label}><h4 className="font-bold text-sm">{text(label)}</h4><p className="text-sm mt-1 break-words">{text(value)}</p></div> : null)}
    {(section === 'all' || section === 'medicine') && <p className="disclaimer text-sm">{text('Approval and availability information is not a promise a medicine is suitable for you. Never start, stop or change medication based on this app.')}</p>}
    {(section === 'doctor' || section === 'all') && facts.links.filter(link => !medicineLink(link.label)).map(link => <a key={link.url} className="source break-words" href={link.url} target="_blank" rel="noreferrer">{text(link.label)} ↗</a>)}
    {(section === 'medicine' || section === 'all' || ['xolair', 'dupixent', 'rhapsido'].includes(section)) && facts.links.filter(link => medicineLink(link.label)).map(link => <a key={link.url} className="source break-words" href={link.url} target="_blank" rel="noreferrer">{text(link.label)} ↗</a>)}
  </section>;
}

export function ResearchAgeChoice() {
  const { profile, update } = useAerd();
  const country = useCountry();
  const { text } = useReadingLanguage();
  if (!researchGated(country) || !profile) return null;
  return <div className="stack"><CountryFacts section="consent"/><div className="form-field"><label htmlFor="research-age">{text('Age group for research consent')}</label>
    <select id="research-age" className="field" value={profile.researchAgeBand ?? ''} onChange={event => {
      const value = event.target.value as ResearchAgeBand;
      if (value) update(p => ({ ...p, researchAgeBand: value }));
    }}>
      <option value="">{text('Not selected')}</option><option value="under13">{text('Under 13')}</option><option value="13to14">{text('13–14')}</option><option value="15">{text('15')}</option><option value="16to17">{text('16–17')}</option><option value="adult">{text('18 or older')}</option>
    </select></div>{!countryResearchAllowed(profile) && <p className="text-sm text-muted-foreground">{text('Research sharing and invitations stay unavailable until you meet the country’s consent requirements. Where parental consent is required, it must be verified; this app does not offer that verification. Your existing records are not changed.')}</p>}</div>;
}
