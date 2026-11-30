/** HivesDaily v1 countries, in picker order. Emergency, crisis, poison, consent and doctor facts carried from the fleet country data; medicine status verified Nov 30, 2026. */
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
/** A country someone can pick: one of the six, or a neutral "Other country" that shows no country's numbers. */
export type CountryPick = CountryCode | 'other';
export type CountryFacts = {
 emergency: string; crisis: string; poison?: string;
 /** Xolair, Dupixent and Rhapsido status for chronic hives in this country. */
 xolair: string; dupixent: string; rhapsido: string;
 /** Local medicine names that differ. */
 names?: string;
 doctor: string;
 /** Getting to a hives specialist and what to bring. */
 care: string;
 consent?: string;
 links: readonly { label: string; url: string }[];
};

const XOLAIR = 'Approved for chronic hives here. Ask your specialist whether it fits you and how it is covered.';
const DUPIXENT_ASK = 'Ask your specialist. Approval of Dupixent for chronic hives differs by country.';
const CAREFUL_CARE = 'Ask for a referral to a dermatologist or an allergy and immunology specialist with an interest in chronic hives (urticaria). Bring your weekly hive scores and photos of your hives.';
const APPROVAL_NOTE = ' Approval is not the same as coverage; ask your specialist whether it is available to you.';
export const COUNTRY_FACTS: Record<CountryCode, CountryFacts> = {
 US: {
  emergency: '911.',
  crisis: '988 Suicide and Crisis Lifeline: call or text 988, free, 24 hours.',
  poison: 'Poison Help 1 800 222 1222.',
  xolair: XOLAIR,
  dupixent: 'Approved by the FDA in April 2025 for people 12 and older whose chronic hives stay active despite antihistamines.',
  rhapsido: 'Approved by the FDA on Sep 30, 2025, for adults whose chronic hives stay active despite antihistamines.',
  names: 'Ciclosporin is spelled cyclosporine in the US.',
  doctor: 'Start with your primary care doctor, who can refer you to a dermatologist or an allergist and immunologist.',
  care: CAREFUL_CARE,
  links: [{ label: 'Regeneron — Dupixent FDA approval for chronic hives', url: 'https://investor.regeneron.com/news-releases/news-release-details/dupixentr-dupilumab-approved-us-first-new-targeted-therapy-over' }, { label: 'Novartis — Rhapsido FDA approval', url: 'https://www.novartis.com/us-en/news/media-releases/novartis-receives-fda-approval-rhapsido-remibrutinib-only-oral-targeted-btki-treatment-chronic-spontaneous-urticaria-csu' }],
 },
 CA: {
  emergency: '911.',
  crisis: '988 Suicide Crisis Helpline: call or text 988, free, 24 hours.',
  xolair: XOLAIR,
  dupixent: DUPIXENT_ASK,
  rhapsido: 'Approved in the United States, and approved by Health Canada in July 2026 for adults whose chronic hives stay active despite antihistamines.' + APPROVAL_NOTE,
  doctor: 'Start with your family doctor, who can refer you to a dermatologist or an allergist (clinical immunology and allergy).',
  care: CAREFUL_CARE,
  links: [{ label: 'Novartis Canada — Rhapsido Health Canada approval', url: 'https://www.novartis.com/ca-en/news/media-releases/novartis-receives-health-canada-approval-rrhapsido-remibrutinib-tablets-oral-treatment-adults-csu' }],
 },
 GB: {
  emergency: '999. Health advice: NHS 111 (choose the mental health option for a crisis).',
  crisis: 'Samaritans 116 123, free, 24 hours. Shout, text 85258.',
  xolair: XOLAIR,
  dupixent: DUPIXENT_ASK,
  rhapsido: 'Approved in the United States, and approved in the UK by the MHRA in August 2026 for adults whose chronic hives stay active despite antihistamines.' + APPROVAL_NOTE,
  doctor: 'Start with a GP. The GP refers through the NHS to a dermatologist or an allergy and immunology clinic. Use NHS Find a GP on nhs.uk. You cannot refer yourself to an NHS specialist without a GP letter.',
  care: CAREFUL_CARE,
  consent: '13.',
  links: [{ label: 'NHS Find a GP', url: 'https://www.nhs.uk/service-search/find-a-gp' }, { label: 'NHS service search', url: 'https://www.nhs.uk/service-search/' }, { label: 'MHRA — remibrutinib approval', url: 'https://www.gov.uk/government/news/mhra-approves-remibrutinib-for-adults-with-chronic-spontaneous-urticaria' }],
 },
 IE: {
  emergency: '999 or 112.',
  crisis: 'Samaritans 116 123, free, 24 hours. Pieta 1800 247 247, free, 24 hours, or text HELP to 51444.',
  poison: 'National Poisons Information Centre 01 809 2166, 8am to 10pm.',
  xolair: XOLAIR,
  dupixent: DUPIXENT_ASK,
  rhapsido: 'Approved in the United States, and approved in the European Union, which includes Ireland, in April 2026 for adults whose chronic hives stay active despite antihistamines.' + APPROVAL_NOTE,
  doctor: 'Start with a GP. A GP referral is required to see a consultant for the first time. Use the HSE Find a GP service and the Medical Council register to check a doctor is registered. The specialist is a consultant dermatologist or immunologist.',
  care: CAREFUL_CARE,
  consent: '16.',
  links: [{ label: 'HSE Find a GP', url: 'https://www2.hse.ie/services/find-a-gp/' }, { label: 'Medical Council register', url: 'https://www.medicalcouncil.ie/public-information/check-the-register/' }, { label: 'Novartis — Rhapsido European Commission approval', url: 'https://www.novartis.com/news/media-releases/novartis-rhapsido-receives-european-commission-approval-first-oral-targeted-treatment-chronic-spontaneous-urticaria' }],
 },
 AU: {
  emergency: '000. 112 also works from a mobile.',
  crisis: 'Lifeline 13 11 14. Healthdirect 1800 022 222.',
  poison: 'Poisons Information 13 11 26.',
  xolair: XOLAIR,
  dupixent: DUPIXENT_ASK,
  rhapsido: 'Approved in the United States, and approved in Australia by the TGA in May 2026 for adults whose chronic hives stay active despite antihistamines.' + APPROVAL_NOTE,
  doctor: 'Start with a GP. The GP refers to a dermatologist or a clinical immunologist and allergist. Use the healthdirect Service Finder to find a GP or a specialist.',
  care: CAREFUL_CARE,
  consent: 'Strictest handling for everyone under 18, and treat under 15s as needing a parent or guardian to consent.',
  links: [{ label: 'healthdirect Service Finder', url: 'https://www.healthdirect.gov.au/australian-health-services' }, { label: 'TGA — Rhapsido product information', url: 'https://www.tga.gov.au/resources/auspmd/rhapsido-remibrutinib' }],
 },
 NZ: {
  emergency: '111.',
  crisis: 'Need to Talk, call or text 1737, free, 24 hours. Healthline 0800 611 116. Lifeline 0800 543 354.',
  poison: 'National Poisons Centre 0800 764 766.',
  xolair: XOLAIR,
  dupixent: DUPIXENT_ASK,
  rhapsido: 'Approved in the United States. We could not confirm an approval in New Zealand yet. Ask your specialist.',
  doctor: 'Start with a GP. You usually need to see your GP first for a referral to a dermatologist or a clinical immunologist for public care. Use Healthpoint (healthpoint.co.nz) to find a GP or a clinic.',
  care: CAREFUL_CARE,
  consent: 'Strictest handling for everyone under 18.',
  links: [{ label: 'Healthpoint', url: 'https://www.healthpoint.co.nz/' }],
 },
};

export function countryFacts(country: CountryPreference | undefined): CountryFacts | undefined {
 return country && country !== 'other' ? COUNTRY_FACTS[country] : undefined;
}

/** Local names apply to display strings only; never touch URLs, user input or records. */
export function countryText(text: string, _country: CountryPreference | undefined): string {
 return text;
}

export function countryProfile<T extends { country?: CountryPreference | undefined }>(profile: T, country: CountryPick): T {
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
