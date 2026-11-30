export const DISCLAIMER = 'This app is education and tracking only. It is not medical advice. Never start, stop, or change a medication without your doctor. If you are struggling to breathe, coughing up blood, or have chest pain, call emergency services.';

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
export type CheckField = { key: string; label: string; options: readonly string[]; watch?: boolean; symptom?: boolean };
/**
 * Stored check shape: `values` holds 10 numbers.
 * 0 sputum amount, 1 sputum colour, 2 cough, 3 breathlessness, 4 energy, 5 cold or flu signs
 * (fields 1 to 6), 6 clearance sessions and 7 clearance method (field 7, two entries),
 * 8 daily pill status for the lead daily pill (field 8), 9 antibiotics (field 9).
 * Field 10, the flare up watch, is computed from stored answers and never asked.
 */
export const CHECK_FIELDS: readonly CheckField[] = [
 { key: 'amount', label: 'Sputum amount today', options: ['None', 'Less than a teaspoon', 'Teaspoon to egg cup', 'Egg cup to cup', 'More than a cup'], watch: true, symptom: true },
 { key: 'colour', label: 'Sputum colour today', options: ['None', 'Clear or white', 'Pale yellow', 'Yellow', 'Green', 'Dark green', 'Blood stained'], watch: true, symptom: true },
 { key: 'cough', label: 'Cough today', options: ['None', 'Mild', 'Moderate', 'Severe', 'Very severe'], watch: true, symptom: true },
 { key: 'breath', label: 'Breathlessness today', options: ['None', 'Only on hills or hurrying', 'Walk slower than others', 'Stop after a few minutes', 'Too breathless to wash or dress'], watch: true, symptom: true },
 { key: 'energy', label: 'Energy today', options: ['Not tired', 'A little tired', 'Tired but managing', 'Tiredness stops some things', 'Too tired for usual activities'], watch: true, symptom: true },
 { key: 'cold', label: 'Cold or flu signs today', options: ['None', 'Sore throat or runny nose', 'Fever', 'Feel like an infection is coming'], symptom: true },
 { key: 'clearance', label: 'Airway clearance done today', options: ['Not yet', 'Once', 'Twice', 'Three or more'] },
 { key: 'method', label: 'Clearance method', options: ['Breathing exercises', 'Device', 'Nebuliser first', 'Exercise', 'Other'] },
 { key: 'pill', label: 'Daily pill taken today', options: ['Taken', 'Missed', 'Not on it'] },
 { key: 'antibiotics', label: 'Antibiotics today', options: ['None', 'Daily prevention dose', 'Flare up course day'] },
];
export const CHECK_VALUE_COUNT = CHECK_FIELDS.length;
export const IDX = { amount: 0, colour: 1, cough: 2, breath: 3, energy: 4, cold: 5, clearance: 6, method: 7, pill: 8, antibiotics: 9 } as const;
/** Indexes of the five symptoms the flare up watch compares against your usual level. */
export const WATCH_FIELDS = [0, 1, 2, 3, 4] as const;
/** Indexes of the six symptom fields used for the personal symptom score. */
export const SYMPTOM_FIELDS = [0, 1, 2, 3, 4, 5] as const;
export const PILL_OPTIONS = CHECK_FIELDS[IDX.pill]!.options;
export const CLEARANCE_METHODS = CHECK_FIELDS[IDX.method]!.options;
export const blankCheckValues = () => [0, 0, 0, 0, 0, 0, 0, 0, 2, 0];

export const TRIGGERS = ['Cold or flu going around', 'Missed clearance', 'Missed medication', 'Cold or dry air', 'Smoke or dust', 'Tired or run down', 'Unknown'];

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
