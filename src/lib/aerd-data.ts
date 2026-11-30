export const DISCLAIMER = 'This app is education and tracking only. It is not medical advice. Never start, stop, or change a medication without your doctor. If your throat or tongue swells, or you have trouble breathing or swallowing, call emergency services.';
/** The urgent care line shown under forms. */
export const URGENT_LINE = 'Swelling of the throat or tongue, or trouble breathing or swallowing, needs emergency care now.';

/** Inside headline, APP COPY. */
export const HEADLINE = 'Your Daily Chronic Hives Companion.';

// PLACEHOLDER: hivesdaily.com is available but NOT bought and this mailbox does not exist yet. Replace before any store submission.
export const SUPPORT_EMAIL = 'help@hivesdaily.com';

/** Sources named in the HivesDaily content pack (Nov 29, 2026). */
export const SOURCES = {
 association: 'https://www.bronchandntm.org',
 worldDay: 'https://worldbronchiectasisday.org',
 bts: 'https://brit-thoracic.org.uk/document-library/guidelines/bronchiectasis/bts-guideline-for-bronchiectasis-in-adults',
 bmj: 'https://bestpractice.bmj.com/topics/en-us/1007',
 best: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6958700/',
 brinsupriUs: 'https://www.drugs.com/newdrugs/fda-approves-brinsupri-brensocatib-non-cystic-fibrosis-bronchiectasis-6592.html',
 brinsupriEu: 'https://www.ema.europa.eu/en/medicines/human/EPAR/brinsupri',
 brinsupriUk: 'https://www.gov.uk/government/news/brensocatib-licensed-as-the-first-medicine-specifically-designed-to-treat-non-cystic-fibrosis-bronchiectasis-in-patients-12-years-and-older',
 nice: 'https://www.nice.org.uk/guidance/ta1188',
};
export const SOURCE_TITLES: Record<string, string> = {
 association: 'Bronchiectasis and NTM Association — patient organisation',
 worldDay: 'World Bronchiectasis Day — July 1 each year',
 bts: 'British Thoracic Society — guideline for bronchiectasis in adults',
 bmj: 'BMJ Best Practice — bronchiectasis management approach',
 best: 'Artaraz et al. — the BEST symptom diary paper, Respiratory Research (2020)',
 brinsupriUs: 'Insmed — Brinsupri FDA approval, Aug 12, 2025 (as reproduced on Drugs.com)',
 brinsupriEu: 'European Medicines Agency — Brinsupri (EU approval, Nov 18, 2025)',
 brinsupriUk: 'MHRA — brensocatib UK licence (Feb 2026)',
 nice: 'NICE TA1188 — brensocatib, terminated appraisal (Aug 2026)',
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

export const PRESET_NOTE = 'Schedules are tracking presets, not prescriptions. Confirm each pill, routine and cycle with your own care team, and change it in Meds to match your prescription.';
export const PRESETS = [
 { name: 'Brinsupri (brensocatib)', days: 1, kind: 'Pill', note: 'Once a day, 10 mg or 25 mg as prescribed.' },
 { name: 'Azithromycin (long term)', days: 1, kind: 'Pill', weekdays: [1, 3, 5], note: 'Long term macrolide on set days. Three times a week is the preset pattern.' },
 { name: 'Nebulised saline', days: 1, kind: 'Nebuliser', note: 'Normal or hypertonic saline, as your team set it.' },
 { name: 'Bronchodilator inhaler', days: 1, kind: 'Inhaler', note: 'Often used before clearance or saline.' },
 { name: 'Inhaled antibiotic', days: 1, kind: 'Nebuliser', cycle: { on: 28, off: 28 }, note: 'Specialist led. Preset cycle is 28 days on, 28 days off. Follow the cycle on your own prescription.' },
] as const;
export type Preset = typeof PRESETS[number];

/** Myth and fact cards. Each has a named source; no content from the sister apps carries across. */
export const MYTHS: [string, string, string, string, string][] = [
 ['MYTH', '“Brinsupri replaces my other treatments.”', 'Brinsupri sits on top of standard care. It does not replace airway clearance, nebulised treatments, inhalers or antibiotics your team prescribed.', 'Insmed — Brinsupri approval; BTS guideline', SOURCES.brinsupriUs],
 ['MYTH', '“If I feel fine, I can skip clearance.”', 'Airway clearance is the cornerstone of daily care. Guidance is that everyone with bronchiectasis is taught a method by a respiratory physiotherapist, usually 15 to 30 minutes, 2 or 3 times a day. Ask your team what fits you.', 'BMJ Best Practice summary of BTS guidance', SOURCES.bmj],
 ['FACT', 'Sputum colour is information.', 'Colour is one of the most useful signs you can watch at home. Researchers built a symptom diary that tracks it every day, because it changes when a flare up starts.', 'Artaraz et al., Respiratory Research 2020', SOURCES.best],
 ['FACT', 'A flare up usually means about 14 days of antibiotics.', 'Antibiotics for a flare up are usually chosen from your past sputum results and run for about 14 days. Finishing the course matters. A bad flare up can need hospital care.', 'BTS guideline', SOURCES.bts],
 ['FACT', 'Long term antibiotics need checks first.', 'Before a long term macrolide such as azithromycin starts, doctors rule out NTM infection and check the heart tracing and hearing, because these medicines can affect both.', 'BTS guideline', SOURCES.bts],
];

/** Eat and drink: short Learn style cards. Two are general information only, flagged TO VERIFY in the build report. */
export const EAT_CARDS: { title: string; body: string[]; source?: { label: string; url: string }; general?: boolean }[] = [
 { title: 'Fluids and mucus', general: true, body: ['Many people with bronchiectasis find mucus easier to clear when they drink enough through the day.', 'Ask your care team how much fluid is right for you, especially if you have heart or kidney conditions or a fluid limit.'] },
 { title: 'Eating enough and keeping a healthy weight', body: ['Constant coughing and fighting infection use energy. Keeping a healthy body weight is part of standard care for everyone with bronchiectasis.', 'If your weight is dropping without trying, tell your care team. A dietitian can help.'], source: { label: 'BMJ Best Practice — healthy BMI guidance for all patients', url: SOURCES.bmj } },
 { title: 'Eating on breathless days', body: ['Small, frequent meals can be easier than three big ones when breathing is hard work.', 'Include some protein each time, such as eggs, dairy, fish, beans or meat, to help keep your muscles strong.', 'This is general nutrition, not a treatment.'], source: { label: 'BMJ Best Practice — healthy BMI guidance for all patients', url: SOURCES.bmj } },
 { title: 'Reflux and meal timing', general: true, body: ['Reflux can sit alongside bronchiectasis.', 'Some people find it helps to leave time after eating before lying down. If you have heartburn, a sour taste, or cough after meals, ask your care team about reflux.'] },
];
