export const DISCLAIMER = 'This app is education and tracking only. It is not medical advice. Never start, stop, or change a medication without your doctor. If your throat or tongue swells, or you have trouble breathing or swallowing, call emergency services.';
/** The urgent care line shown under forms. */
export const URGENT_LINE = 'Swelling of the throat or tongue, or trouble breathing or swallowing, needs emergency care now.';

/** Inside headline, APP COPY. */
export const HEADLINE = 'Your Daily Chronic Hives Companion.';

// PLACEHOLDER: hivesdaily.com is available but NOT bought and this mailbox does not exist yet. Replace before any store submission.
export const SUPPORT_EMAIL = 'help@hivesdaily.com';

/** Sources for HivesDaily facts. Each was checked on Nov 30, 2026. */
export const SOURCES = {
 guideline: 'https://pubmed.ncbi.nlm.nih.gov/34536239/',
 mayo: 'https://www.mayoclinic.org/diseases-conditions/chronic-hives/symptoms-causes/syc-20352719',
 nhs: 'https://www.nhs.uk/conditions/hives/',
 dupixentUs: 'https://investor.regeneron.com/news-releases/news-release-details/dupixentr-dupilumab-approved-us-first-new-targeted-therapy-over',
 rhapsidoUs: 'https://www.novartis.com/us-en/news/media-releases/novartis-receives-fda-approval-rhapsido-remibrutinib-only-oral-targeted-btki-treatment-chronic-spontaneous-urticaria-csu',
 rhapsidoCa: 'https://www.novartis.com/ca-en/news/media-releases/novartis-receives-health-canada-approval-rrhapsido-remibrutinib-tablets-oral-treatment-adults-csu',
 rhapsidoUk: 'https://www.gov.uk/government/news/mhra-approves-remibrutinib-for-adults-with-chronic-spontaneous-urticaria',
 rhapsidoEu: 'https://www.novartis.com/news/media-releases/novartis-rhapsido-receives-european-commission-approval-first-oral-targeted-treatment-chronic-spontaneous-urticaria',
 rhapsidoAu: 'https://www.tga.gov.au/resources/auspmd/rhapsido-remibrutinib',
 diet: 'https://www.medicaljournals.se/acta/content/abstract/10.2340/00015555-3015',
 nsaid: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4127533/',
 angioedema: 'https://www.nhs.uk/conditions/angioedema/',
 dermnet: 'https://dermnetnz.org/topics/chronic-urticaria',
 bad: 'https://www.bad.org.uk/pils/urticaria-and-angioedema/',
 dermographism: 'https://dermnetnz.org/topics/dermographism',
};
export const SOURCE_TITLES: Record<string, string> = {
 guideline: 'International EAACI/GA²LEN/EuroGuiDerm/APAAACI urticaria guideline, Allergy (2022)',
 mayo: 'Mayo Clinic — chronic hives, symptoms and causes',
 nhs: 'NHS — hives',
 dupixentUs: 'Regeneron — Dupixent FDA approval for chronic spontaneous urticaria, Apr 18, 2025',
 rhapsidoUs: 'Novartis — Rhapsido FDA approval, Sep 30, 2025',
 rhapsidoCa: 'Novartis Canada — Rhapsido Health Canada approval, Jul 2026',
 rhapsidoUk: 'MHRA — remibrutinib approved for adults with chronic spontaneous urticaria (Aug 2026)',
 rhapsidoEu: 'Novartis — Rhapsido European Commission approval (Apr 2026)',
 rhapsidoAu: 'TGA — Rhapsido (remibrutinib) product information, Australia (May 2026)',
 diet: 'Effect of diet in chronic spontaneous urticaria: a systematic review, Acta Dermato-Venereologica',
 nsaid: 'The incidence of reactions to NSAID painkillers in people with chronic urticaria (PMC)',
 angioedema: 'NHS — angioedema',
 dermnet: 'DermNet — chronic urticaria',
 bad: 'British Association of Dermatologists — urticaria and angioedema patient leaflet',
 dermographism: 'DermNet — dermographism',
};

/** One daily check in field. Stored as the picked option index, in this order. */
export type CheckField = { key: string; label: string; options: readonly string[]; help?: string };
/**
 * Stored check shape: `values` holds 8 numbers.
 * 0 hives (0 to 3), 1 itch (0 to 3), 2 swelling (0 no, 1 yes), 3 itch disturbed sleep (0 to 3),
 * 4 antihistamine doses taken (0 to 4, 4 means 4 or more), 5 mood (0 very low to 4 very good),
 * 6 energy (0 not tired to 4 too tired), 7 today overall (index 0 to 9 for 1 to 10).
 * Hives plus itch is the daily hive activity score (0 to 6) that the weekly UAS7 adds up.
 */
export const CHECK_FIELDS: readonly CheckField[] = [
 { key: 'hives', label: 'Hives (wheals) today', options: ['None', 'Mild: fewer than 20 hives', 'Moderate: 20 to 50 hives', 'Intense: more than 50 hives, or large areas joined together'] },
 { key: 'itch', label: 'Itch today', options: ['None', 'Mild: there, but easy to ignore', 'Moderate: hard to ignore, still able to do things', 'Intense: hard to bear, disrupts sleep and the day'] },
 { key: 'swelling', label: 'Swelling (angioedema) today', options: ['No', 'Yes'] },
 { key: 'sleep', label: 'How much did itch disturb your sleep last night?', options: ['Not at all', 'A little', 'Quite a bit', 'A lot'] },
 { key: 'antihistamine', label: 'Antihistamine doses taken today', options: ['0', '1', '2', '3', '4 or more'], help: 'Many people are prescribed up to four times the standard antihistamine dose. Log what you took, as prescribed.' },
 { key: 'mood', label: 'Mood today', options: ['Very low', 'Low', 'Okay', 'Good', 'Very good'] },
 { key: 'energy', label: 'Energy today', options: ['Not tired', 'A little tired', 'Tired but managing', 'Tiredness stops some things', 'Too tired for usual activities'] },
 { key: 'overall', label: 'How was today overall?', options: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], help: '1 is the worst day, 10 is the best.' },
];
export const CHECK_VALUE_COUNT = CHECK_FIELDS.length;
export const IDX = { hives: 0, itch: 1, swelling: 2, sleep: 3, antihistamine: 4, mood: 5, energy: 6, overall: 7 } as const;
export const blankCheckValues = () => [0, 0, 0, 0, 0, 2, 0, 4];
/** Where the swelling was. Throat or tongue swelling shows the emergency line on the spot. */
export const SWELLING_SITES = ['Lips', 'Eyelids', 'Tongue', 'Throat', 'Hands', 'Feet', 'Other'] as const;
export const EMERGENCY_SITES: readonly string[] = ['Tongue', 'Throat'];

export const TRIGGERS = ['Stress', 'Heat', 'Sweating or exercise', 'Pressure on the skin', 'Tight clothing', 'Alcohol', 'Painkillers (NSAIDs)', 'Infection or illness', 'Not sure'];

/** Weekly hive score (UAS7) bands, in plain words. */
export const UAS7_BANDS: readonly { min: number; max: number; label: string }[] = [
 { min: 0, max: 0, label: 'no hives activity' },
 { min: 1, max: 6, label: 'well controlled' },
 { min: 7, max: 15, label: 'mild' },
 { min: 16, max: 27, label: 'moderate' },
 { min: 28, max: 42, label: 'severe' },
];
export const UAS7_EXPLAINER = 'Each day, your hives (0 to 3) and itch (0 to 3) are added up, and the last 7 days make your weekly score, from 0 to 42. It is the same score hives specialists use.';

/** Your monthly control check: four questions in our own words, each 0 to 4, higher means better controlled. Total 0 to 16. */
export const CONTROL_QUESTIONS: readonly { q: string; options: readonly string[] }[] = [
 { q: 'Over the last 4 weeks, how much have your hives bothered you?', options: ['Very much', 'A lot', 'Somewhat', 'A little', 'Not at all'] },
 { q: 'Over the last 4 weeks, how much have your hives got in the way of your life (work, sleep, time with others)?', options: ['Very much', 'A lot', 'Somewhat', 'A little', 'Not at all'] },
 { q: 'Over the last 4 weeks, how well has your treatment kept your hives in check?', options: ['Not at all', 'A little', 'Somewhat', 'Well', 'Very well'] },
 { q: 'Overall, how well controlled have your hives been over the last 4 weeks?', options: ['Not at all', 'A little', 'Somewhat', 'Well', 'Completely'] },
];

export const PRESET_NOTE = 'Schedules are tracking presets, not prescriptions. HivesDaily does not prescribe. Confirm each medicine, dose and schedule with your own care team, and change it in Meds to match your prescription.';
/** Starter treatment list. perDay is how many times a day the preset is usually taken; injections use an interval in days. */
export const PRESETS = [
 { name: 'Cetirizine', days: 1, kind: 'Pill', perDay: 1, note: 'Second generation antihistamine. The standard dose is once a day; specialists often raise it, up to four times the standard dose. Log the dose and times a day on your prescription.' },
 { name: 'Levocetirizine', days: 1, kind: 'Pill', perDay: 1, note: 'Second generation antihistamine. The standard dose is once a day; specialists often raise it, up to four times the standard dose. Log the dose and times a day on your prescription.' },
 { name: 'Loratadine', days: 1, kind: 'Pill', perDay: 1, note: 'Second generation antihistamine. The standard dose is once a day; specialists often raise it, up to four times the standard dose. Log the dose and times a day on your prescription.' },
 { name: 'Desloratadine', days: 1, kind: 'Pill', perDay: 1, note: 'Second generation antihistamine. The standard dose is once a day; specialists often raise it, up to four times the standard dose. Log the dose and times a day on your prescription.' },
 { name: 'Fexofenadine', days: 1, kind: 'Pill', perDay: 1, note: 'Second generation antihistamine. The standard dose is once a day; specialists often raise it, up to four times the standard dose. Log the dose and times a day on your prescription.' },
 { name: 'Bilastine', days: 1, kind: 'Pill', perDay: 1, note: 'Second generation antihistamine. The standard dose is once a day; specialists often raise it, up to four times the standard dose. Log the dose and times a day on your prescription.' },
 { name: 'Rupatadine', days: 1, kind: 'Pill', perDay: 1, note: 'Second generation antihistamine. The standard dose is once a day; specialists often raise it, up to four times the standard dose. Log the dose and times a day on your prescription.' },
 { name: 'Famotidine (H2 blocker)', days: 1, kind: 'Pill', perDay: 2, note: 'Sometimes added alongside antihistamines. Log the dose on your prescription.' },
 { name: 'Montelukast', days: 1, kind: 'Pill', perDay: 1, note: 'Sometimes added alongside antihistamines. Usually once a day.' },
 { name: 'Xolair (omalizumab)', days: 28, kind: 'Injection', note: 'Injection every 4 weeks. Set the date of your next dose.' },
 { name: 'Dupixent (dupilumab)', days: 14, kind: 'Injection', note: 'Injection every 2 weeks. Set the date of your next dose.' },
 { name: 'Rhapsido (remibrutinib)', days: 1, kind: 'Pill', perDay: 2, note: 'Tablet twice a day. Approval differs by country; see Meds for where you live.' },
 { name: 'Ciclosporin (cyclosporine)', days: 1, kind: 'Pill', perDay: 2, note: 'Specialist led. Needs regular blood pressure and kidney checks.' },
 { name: 'Steroid course (prednisone or prednisolone)', days: 0, kind: 'Course', note: 'Short courses only. Log each course as dated entries; there is no schedule or reminder.' },
] as const;
export type Preset = typeof PRESETS[number];

/** Myth and fact cards. Each has a named source; no content from the sister apps carries across. */
export const MYTHS: [string, string, string, string, string][] = [
 ['MYTH', '“Chronic hives must be an allergy to something I eat.”', 'In chronic hives the cause is inside the immune system, not a single food. Allergy tests rarely find a cause, and cutting out lots of foods rarely helps.', 'International urticaria guideline (2022)', SOURCES.guideline],
 ['MYTH', '“Four antihistamines a day is an overdose.”', 'When your doctor prescribes it, up to four times the standard dose of a second generation antihistamine is the recommended next step for chronic hives. Never raise it on your own.', 'International urticaria guideline (2022)', SOURCES.guideline],
 ['MYTH', '“Hives are contagious.”', 'Chronic hives cannot be passed to anyone else by touch or any other way.', 'DermNet — chronic urticaria', SOURCES.dermnet],
 ['FACT', 'For many people, chronic hives settle in time.', 'Roughly 30 to 50 in 100 people are clear within three years, and about 40 to 70 in 100 after five years. Nobody can promise when.', 'DermNet — chronic urticaria', SOURCES.dermnet],
 ['FACT', 'Throat or tongue swelling is an emergency.', 'Swelling of the tongue or throat, or trouble breathing or swallowing, needs emergency care now. Call your emergency number.', 'NHS — angioedema', SOURCES.angioedema],
 ['FACT', 'Some painkillers can make hives worse.', 'Aspirin, ibuprofen and other NSAID painkillers can flare hives in some people. Ask a pharmacist which painkiller suits you.', 'British Association of Dermatologists', SOURCES.bad],
];

/** Eat and drink: four short Learn style cards, each with a named source. No recipes, no food checker, nothing stamped safe. */
export const EAT_CARDS: { title: string; body: string[]; source?: { label: string; url: string }; general?: boolean }[] = [
 { title: 'Alcohol and hives', body: ['Alcohol widens blood vessels in the skin and can make hives and itch worse for some people.', 'If you notice a pattern, tick Alcohol in your check in. Over a few weeks you can see whether your score is higher on those days.'], source: { label: 'British Association of Dermatologists — urticaria and angioedema patient leaflet', url: SOURCES.bad } },
 { title: 'Painkillers and hives', body: ['Aspirin, ibuprofen, naproxen and other NSAID painkillers can flare hives in some people with chronic hives. Not everyone reacts, and some people react to one but not another.', 'Before you take a painkiller, ask a pharmacist which one suits you. HivesDaily never marks a medicine as safe for you.', 'Do not stop a medicine your doctor prescribed, such as low dose aspirin for your heart, without talking to them first.'], source: { label: 'The incidence of reactions to NSAID painkillers in people with chronic urticaria (PMC)', url: SOURCES.nsaid } },
 { title: 'The low histamine diet, honestly', body: ['Some people try a low histamine or low additive diet. A systematic review found only small studies, with mixed results.', 'If you want to try it, agree a short, set trial with your doctor or a dietitian, and keep logging so you can see whether your weekly score changes. Do not cut out foods long term without a plan.'], source: { label: 'Effect of diet in chronic spontaneous urticaria: a systematic review, Acta Dermato-Venereologica', url: SOURCES.diet } },
 { title: 'Keeping a simple food and symptom note', body: ['You do not need a detailed food diary. If a food or drink seems to matter, write it in the note on your daily check in, and tick the possible triggers that fit.', 'Patterns shows how often you ticked each trigger next to your hive score. A tick is your own note, not proof of a cause, so bring it to your doctor rather than cutting foods on your own.'], source: { label: 'British Association of Dermatologists — urticaria and angioedema patient leaflet', url: SOURCES.bad } },
];
