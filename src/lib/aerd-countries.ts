/** HivesDaily v1 countries, in picker order. English only. Facts and sources: docs/hivesdaily-country-facts-nov29.md */
export const COUNTRIES = [
 { code: 'US', name: 'United States', flag: '🇺🇸' },
 { code: 'CA', name: 'Canada', flag: '🇨🇦' },
 { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
 { code: 'IE', name: 'Ireland', flag: '🇮🇪' },
 { code: 'AU', name: 'Australia', flag: '🇦🇺' },
 { code: 'NZ', name: 'New Zealand', flag: '🇳🇿' },
] as const;
export type CountryCode = typeof COUNTRIES[number]['code'];
export type CountryPreference = CountryCode | '' | 'other';
export type CountryFacts = {
 emergency: string; crisis: string; poison?: string;
 /** Brinsupri approval and funding status in this country. */
 brinsupri: string;
 /** Local medicine names that differ. */
 names?: string;
 doctor: string;
 /** Respiratory physiotherapy and sputum culture route. */
 care: string;
 consent?: string;
 links: readonly { label: string; url: string }[];
};

const NOT_APPROVED = (country: string) => `Brinsupri is not approved in ${country} yet. The rest of HivesDaily works the same here, because daily care is the core of it.`;
const CAREFUL_CARE = 'Ask your GP or your respiratory team about a referral to a respiratory physiotherapist to learn a clearance method, and about how sputum samples are sent for culture where you live.';

export const COUNTRY_FACTS: Record<CountryCode, CountryFacts> = {
 US: {
  emergency: '911.',
  crisis: '988 Suicide and Crisis Lifeline: call or text 988, free, 24 hours.',
  poison: 'Poison Help 1 800 222 1222.',
  brinsupri: 'Approved by the FDA on Aug 12, 2025, for people 12 and older with bronchiectasis not caused by cystic fibrosis. 10 mg or 25 mg, one tablet once a day, as prescribed.',
  names: 'Salbutamol is called albuterol in the US.',
  doctor: 'Start with your primary care doctor, who can refer you to a pulmonologist. The Bronchiectasis and NTM Association lists care centers.',
  care: CAREFUL_CARE,
  links: [{ label: 'Bronchiectasis and NTM Association', url: 'https://www.bronchandntm.org' }, { label: 'Insmed — Brinsupri FDA approval', url: 'https://www.drugs.com/newdrugs/fda-approves-brinsupri-brensocatib-non-cystic-fibrosis-bronchiectasis-6592.html' }],
 },
 CA: {
  emergency: '911.',
  crisis: '988 Suicide Crisis Helpline: call or text 988, free, 24 hours.',
  brinsupri: NOT_APPROVED('Canada'),
  doctor: 'Start with your family doctor, who can refer you to a respirologist.',
  care: CAREFUL_CARE,
  links: [],
 },
 GB: {
  emergency: '999. Health advice: NHS 111 (choose the mental health option for a crisis).',
  crisis: 'Samaritans 116 123, free, 24 hours. Shout, text 85258.',
  brinsupri: 'Licensed in the UK by the MHRA on Feb 20, 2026, for people 12 and older who had two or more flare ups in the past year, 25 mg once a day. It is not routinely funded on the NHS: NICE ended its appraisal (TA1188) in August 2026 with no recommendation.',
  doctor: 'Start with a GP. The GP refers through the NHS to a respiratory physician (the specialty is called respiratory medicine). Use NHS Find a GP on nhs.uk. You cannot refer yourself to an NHS specialist without a GP letter.',
  care: CAREFUL_CARE,
  consent: '13.',
  links: [{ label: 'NHS Find a GP', url: 'https://www.nhs.uk/service-search/find-a-gp' }, { label: 'NHS service search', url: 'https://www.nhs.uk/service-search/' }, { label: 'NICE TA1188', url: 'https://www.nice.org.uk/guidance/ta1188' }, { label: 'MHRA — brensocatib licence', url: 'https://www.gov.uk/government/news/brensocatib-licensed-as-the-first-medicine-specifically-designed-to-treat-non-cystic-fibrosis-bronchiectasis-in-patients-12-years-and-older' }],
 },
 IE: {
  emergency: '999 or 112.',
  crisis: 'Samaritans 116 123, free, 24 hours. Pieta 1800 247 247, free, 24 hours, or text HELP to 51444.',
  poison: 'National Poisons Information Centre 01 809 2166, 8am to 10pm.',
  brinsupri: 'Covered by the EU approval of Nov 18, 2025: 25 mg once a day, for people 12 and older who had two or more flare ups in the prior 12 months. Ask your respiratory consultant whether and how it is available to you.',
  doctor: 'Start with a GP. A GP referral is required to see a consultant for the first time. Use the HSE Find a GP service and the Medical Council register to check a doctor is registered. The specialist is a respiratory consultant.',
  care: CAREFUL_CARE,
  consent: '16.',
  links: [{ label: 'HSE Find a GP', url: 'https://www2.hse.ie/services/find-a-gp/' }, { label: 'Medical Council register', url: 'https://www.medicalcouncil.ie/public-information/check-the-register/' }, { label: 'European Medicines Agency — Brinsupri', url: 'https://www.ema.europa.eu/en/medicines/human/EPAR/brinsupri' }],
 },
 AU: {
  emergency: '000. 112 also works from a mobile.',
  crisis: 'Lifeline 13 11 14. Healthdirect 1800 022 222.',
  poison: 'Poisons Information 13 11 26.',
  brinsupri: NOT_APPROVED('Australia'),
  doctor: 'Start with a GP. The GP refers to a respiratory physician. Use the healthdirect Service Finder to find a GP or a specialist.',
  care: CAREFUL_CARE,
  consent: 'Strictest handling for everyone under 18, and treat under 15s as needing a parent or guardian to consent.',
  links: [{ label: 'healthdirect Service Finder', url: 'https://www.healthdirect.gov.au/australian-health-services' }],
 },
 NZ: {
  emergency: '111.',
  crisis: 'Need to Talk, call or text 1737, free, 24 hours. Healthline 0800 611 116. Lifeline 0800 543 354.',
  poison: 'National Poisons Centre 0800 764 766.',
  brinsupri: NOT_APPROVED('New Zealand'),
  doctor: 'Start with a GP. You usually need to see your GP first for a referral to a respiratory physician for public care. Use Healthpoint (healthpoint.co.nz) to find a GP or a clinic.',
  care: CAREFUL_CARE,
  consent: 'Strictest handling for everyone under 18.',
  links: [{ label: 'Healthpoint', url: 'https://www.healthpoint.co.nz/' }],
 },
};

export function countryFacts(country: CountryPreference | undefined): CountryFacts | undefined {
 return country && country !== 'other' ? COUNTRY_FACTS[country] : undefined;
}

/** Local names apply to display strings only; never touch URLs, user input or records. */
export function countryText(text: string, country: CountryPreference | undefined): string {
 if (country !== 'US') return text;
 return text.replace(/\bsalbutamol\b/g, 'albuterol').replace(/\bSalbutamol\b/g, 'Albuterol');
}

export function countryProfile<T extends { country?: CountryPreference | undefined }>(profile: T, country: CountryCode): T {
 return { ...profile, country };
}

/** Countries whose research consent age gate applies (unchanged from the fixed family app rules). US and Canada keep their original behaviour. */
export const RESEARCH_GATED: readonly CountryCode[] = ['GB', 'IE', 'AU', 'NZ'];
export function researchGated(country: CountryPreference | undefined) { return Boolean(country && (RESEARCH_GATED as readonly string[]).includes(country)); }
export const RESEARCH_AGE_BANDS = ['under13', '13to14', '15', '16to17', 'adult'] as const;
export type ResearchAgeBand = typeof RESEARCH_AGE_BANDS[number];
/** No unverified parental checkbox: minors needing verification cannot opt in. */
export function countryResearchAllowed(profile: { country?: CountryPreference | undefined; researchAgeBand?: ResearchAgeBand | undefined } | null | undefined): boolean {
 if (!researchGated(profile?.country)) return true;
 const age = profile?.researchAgeBand;
 if (profile?.country === 'GB') return Boolean(age && age !== 'under13');
 if (profile?.country === 'IE') return age === '16to17' || age === 'adult';
 return age === 'adult';
}
