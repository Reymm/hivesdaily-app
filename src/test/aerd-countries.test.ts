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
  it('US and Canada are adults only too (Matt, 18 Dec 2026): locked until 18 or older is confirmed', () => {
    for (const country of ['US','CA'] as const) { expect(countryResearchAllowed({country})).toBe(false); expect(countryResearchAllowed({country,researchAgeBand:'16to17'})).toBe(false); expect(countryResearchAllowed({country,researchAgeBand:'adult'})).toBe(true); }
  });
  it('Xolair, Dupixent and Rhapsido status lines follow the content pack per country', () => {
    for (const c of COUNTRIES) {
      expect(countryFacts(c.code)?.xolair).toMatch(/^Approved for chronic hives here\./);
      expect(countryFacts(c.code)?.rhapsido).toMatch(/United States|FDA/);
      for (const k of ['xolair','dupixent','rhapsido'] as const) expect(countryFacts(c.code)?.[k]).not.toMatch(/\$|£|€|price/i);
    }
    expect(countryFacts('US')?.dupixent).toContain('April 2025');
    expect(countryFacts('US')?.rhapsido).toContain('Sep 30, 2025');
    for (const c of ['CA','GB','IE','AU','NZ'] as const) expect(countryFacts(c)?.dupixent).toBe('Ask your specialist. Approval of Dupixent for chronic hives differs by country.');
    expect(countryFacts('CA')?.rhapsido).toBe('Approved in the United States. Not yet approved in Canada. Ask your specialist.');
    expect(countryFacts('GB')?.rhapsido).toBe('Approved in the United States. Not yet approved in the UK. Ask your specialist.');
    expect(countryFacts('IE')?.rhapsido).toBe('Approved in the United States. Not yet approved in Ireland. Ask your specialist.');
    expect(countryFacts('AU')?.rhapsido).toBe('Approved in the United States. Not yet approved in Australia. Ask your specialist.');
    expect(countryFacts('NZ')?.rhapsido).toBe('Approved in the United States. Not yet approved in New Zealand. Ask your specialist.');
    for (const c of ['CA','GB','IE','AU','NZ'] as const) expect(JSON.stringify(countryFacts(c))).not.toMatch(/Health Canada|MHRA|European Commission|TGA|2026/);
  });
  it('doctor routes point to a hives specialist, never a lung specialist', () => {
    for (const c of COUNTRIES) { expect(countryFacts(c.code)?.doctor).toMatch(/dermatolog/); expect(countryFacts(c.code)?.doctor).not.toMatch(/respir|pulmon|lung|bronch/i); }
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
  it('local medicine names are a note only and never rewrite display text', () => {
    expect(countryFacts('US')?.names).toBe('Ciclosporin is spelled cyclosporine in the US.');
    expect(countryText('Ciclosporin (cyclosporine)', 'US')).toBe('Ciclosporin (cyclosporine)');
  });
  it('country switching changes only the country preference and round-trips old backups', () => {
    const p = blankProfile();
    p.checks.push({ id:'first',date:'2026-11-29',values:[1,2,1,3,4,3,2,1],swelling:['Lips'],taken:['med'],pills:{},triggers:['Heat'],note:'Unchanged words' });
    p.treatments.push({id:'med',name:'Cetirizine',kind:'Pill',days:1,next:'2026-11-29',started:'2026-11-29',dose:'25 mg',reminder:true,time:'10:30',notes:[],history:[]});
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
  it('UK research is adults only (Matt, 18 Dec 2026; was 13 and over)', () => {
    for (const age of ['under13','13to14','15','16to17'] as const) expect(countryResearchAllowed({country:'GB',researchAgeBand:age})).toBe(false);
    expect(countryResearchAllowed({country:'GB',researchAgeBand:'adult'})).toBe(true);
  });
  it('Ireland research is adults only (Matt, 18 Dec 2026; was 16 and over)', () => {
    for (const age of ['under13','13to14','15','16to17'] as const) expect(countryResearchAllowed({country:'IE',researchAgeBand:age})).toBe(false);
    expect(countryResearchAllowed({country:'IE',researchAgeBand:'adult'})).toBe(true);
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
    expect(researchResources.map(r=>r.url_or_null)).toEqual(['https://www.aafa.org/hives/','https://www.urticariaday.org']);
  });
});