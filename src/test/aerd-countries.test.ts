import { describe, expect, it } from 'vitest';
import { COUNTRIES, countryFacts, countryProfile, countryResearchAllowed, countryText } from '@/lib/aerd-countries';
import { blankProfile, parseBackup, type Store } from '@/lib/aerd-store';
import { changeResearch, answerPopup, appendConsent, popupEligible } from '@/lib/aerd-consent';
import { researchResources } from '@/lib/aerd-research';

describe('country facts and safety rules', () => {
  it('offers exactly the six HivesDaily countries in order, with no India', () => {
    expect(COUNTRIES.map(c => c.code)).toEqual(['US','CA','GB','IE','AU','NZ']);
    expect(COUNTRIES.map(c => c.name)).toEqual(['United States','Canada','United Kingdom','Ireland','Australia','New Zealand']);
  });
  it('US and Canada keep their original research behaviour (no age gate)', () => {
    for (const country of ['US','CA'] as const) expect(countryResearchAllowed({country})).toBe(true);
  });
  it('Brinsupri status lines follow the content pack per country', () => {
    expect(countryFacts('US')?.brinsupri).toContain('Aug 12, 2025');
    expect(countryFacts('US')?.brinsupri).toContain('10 mg or 25 mg');
    expect(countryFacts('CA')?.brinsupri).toBe('Brinsupri is not approved in Canada yet. The rest of HivesDaily works the same here, because daily care is the core of it.');
    expect(countryFacts('GB')?.brinsupri).toContain('not routinely funded on the NHS');
    expect(countryFacts('GB')?.brinsupri).toContain('TA1188');
    expect(countryFacts('IE')?.brinsupri).toContain('Nov 18, 2025');
    expect(countryFacts('IE')?.brinsupri).toContain('two or more flare ups');
    for (const c of ['AU','NZ'] as const) expect(countryFacts(c)?.brinsupri).toMatch(/^Brinsupri is not approved in .* yet\./);
    for (const c of COUNTRIES) expect(countryFacts(c.code)?.brinsupri).not.toMatch(/\$|£|€|price/i);
  });
  it('emergency and crisis numbers per country', () => {
    expect(countryFacts('US')?.emergency).toBe('911.');
    expect(countryFacts('CA')?.crisis).toContain('988');
    expect(countryFacts('GB')?.emergency).toBe('999. Health advice: NHS 111 (choose the mental health option for a crisis).');
    expect(countryFacts('GB')?.crisis).toContain('Samaritans 116 123');
    expect(countryFacts('IE')?.emergency).toBe('999 or 112.');
    expect(countryFacts('AU')?.emergency).toBe('000. 112 also works from a mobile.');
    expect(countryFacts('NZ')?.crisis).toContain('call or text 1737, free, 24 hours');
  });
  it('local medicine names apply to US display text only', () => {
    expect(countryText('Bronchodilator such as salbutamol', 'US')).toBe('Bronchodilator such as albuterol');
    expect(countryText('Bronchodilator such as salbutamol', 'GB')).toBe('Bronchodilator such as salbutamol');
  });
  it('country switching changes only the country preference and round-trips old backups', () => {
    const p = blankProfile();
    p.checks.push({ id:'first',date:'2026-11-29',values:[1,2,1,3,4,3,2,1],swelling:['Lips'],taken:['med'],pills:{},triggers:['Heat'],note:'Unchanged words' });
    p.treatments.push({id:'med',name:'Brinsupri (brensocatib)',kind:'Pill',days:1,next:'2026-11-29',started:'2026-11-29',dose:'25 mg',reminder:true,time:'10:30',notes:[],history:[]});
    const store: Store = {version:1,active:p.id,profiles:[p],research:{share:true,invite:false,shareFirstOn:'2026-11-28',inviteFirstOn:''}};
    for (const c of COUNTRIES) {
      const next = parseBackup(JSON.stringify({...store,profiles:[countryProfile(p,c.code)]}));
      const {country,...unchanged}=next.profiles[0]??{};
      expect(country).toBe(c.code);
      expect(unchanged).toEqual(p);
      expect(next.research).toEqual(store.research);
    }
    expect(parseBackup(JSON.stringify(store))).toEqual(store);
  });
  it('UK consent starts at 13', () => {
    expect(countryResearchAllowed({country:'GB',researchAgeBand:'under13'})).toBe(false);
    expect(countryResearchAllowed({country:'GB',researchAgeBand:'13to14'})).toBe(true);
  });
  it('Ireland consent starts at 16', () => {
    expect(countryResearchAllowed({country:'IE',researchAgeBand:'15'})).toBe(false);
    expect(countryResearchAllowed({country:'IE',researchAgeBand:'16to17'})).toBe(true);
  });
  for (const country of ['AU','NZ'] as const) it(`${country} blocks all under-18 opt-ins without verified parental consent`, () => {
    for (const age of ['under13','13to14','15','16to17'] as const) {
      const p = {...blankProfile(),country,researchAgeBand:age};
      p.checks.push({id:'first',date:'2026-11-29',values:[1,1,0,1,1,2,1,4],swelling:[],taken:[],pills:{},triggers:[],note:''});
      const s:Store={version:1,active:p.id,profiles:[p]};
      expect(countryResearchAllowed(p)).toBe(false);
      expect(changeResearch(s,'share',true)).toBe(s);
      expect(changeResearch(s,'invite',true)).toBe(s);
      expect(answerPopup(s,true,true)).toBe(s);
      expect(popupEligible(s,p)).toBe(false);
    }
    expect(countryResearchAllowed({country,researchAgeBand:'adult'})).toBe(true);
    expect(countryResearchAllowed({country})).toBe(false);
  });
  it('records country and language only on new consent events', () => {
    const p = {...blankProfile(),country:'GB' as const,readingLanguage:'en-CA' as const,researchAgeBand:'adult' as const};
    const s:Store={version:1,active:p.id,profiles:[p]};
    const recorded=appendConsent(s,'popup_shown','popup');
    expect(recorded.consentEvents?.[0]).toMatchObject({country:'GB',language:'en-CA'});
    const next=appendConsent({...recorded,profiles:[countryProfile(p,'IE')]},'popup_declined','popup');
    expect(next.consentEvents?.[0]).toEqual(recorded.consentEvents?.[0]);
    expect(next.consentEvents?.[1]?.country).toBe('IE');
  });
  it('links only public HivesDaily community resources', () => {
    expect(researchResources.map(r=>r.url_or_null)).toEqual(['https://www.bronchandntm.org','https://worldbronchiectasisday.org']);
  });
});