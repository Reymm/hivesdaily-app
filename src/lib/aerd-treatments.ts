import { addDays, daysUntil, id, today, type Profile, type Treatment } from './aerd-store';
import { PRESETS, SOURCES, type Preset } from './aerd-data';

/** Plain language treatment information from the HivesDaily content pack, Section 2. Education only. */
export type TreatmentInfo = {
 key: string; brand: string; daily: boolean;
 summary: string; giving?: string;
 missed?: string; warnings: string[]; notes?: string[];
 source: { label: string; url: string };
};

export const TREATMENT_INFO: Record<string, TreatmentInfo> = {
 brinsupri: { key: 'brinsupri', brand: 'Brinsupri (brensocatib)', daily: true,
  summary: 'A pill taken once a day, made by Insmed. It is the first medicine approved to treat bronchiectasis itself rather than only its infections. It blocks an enzyme called DPP1, which turns down the airway inflammation that drives the damage. It sits on top of standard care and does not replace it.',
  giving: 'One tablet once a day, with or without food. 10 mg or 25 mg, as prescribed.',
  missed: 'If a dose is missed, take the next one at the normal time the next day.',
  warnings: ['Gum or tooth problems.', 'New skin rashes or skin changes.', 'Ask before any live vaccine while you take it.'],
  notes: ['In the ASPEN trial, people on Brinsupri had about 21 percent fewer flare ups a year at 10 mg and about 19 percent fewer at 25 mg than people on placebo, and their first flare up came later.'],
  source: { label: 'Insmed — Brinsupri FDA approval and label (as reproduced on Drugs.com)', url: SOURCES.brinsupriUs } },
 macrolide: { key: 'macrolide', brand: 'Long term macrolide antibiotic', daily: false,
  summary: 'For people with frequent flare ups, commonly three or more a year, a low dose macrolide such as azithromycin (often 250 to 500 mg three times a week) or erythromycin can be taken long term to cut flare ups.',
  giving: 'On the set days your team chose, for example Monday, Wednesday and Friday.',
  warnings: ['Before starting, doctors rule out NTM infection and check your heart tracing and your hearing, because macrolides can affect both.', 'Tell your team about any change in hearing or a racing or uneven heartbeat.'],
  source: { label: 'British Thoracic Society — guideline for bronchiectasis in adults', url: SOURCES.bts } },
 saline: { key: 'saline', brand: 'Nebulised saline', daily: true,
  summary: 'Salty water through a nebuliser, normal saline or hypertonic saline at 3 to 7 percent, to thin mucus when clearance alone is not enough.',
  giving: 'Often taken after a bronchodilator, and before or with your clearance session. Your team sets the strength and order.',
  warnings: ['Use only the strength your team prescribed.'],
  source: { label: 'British Thoracic Society — guideline for bronchiectasis in adults', url: SOURCES.bts } },
 bronchodilator: { key: 'bronchodilator', brand: 'Bronchodilator inhaler', daily: true,
  summary: 'Inhalers such as salbutamol open the airways for people with airflow blockage. They are often used before clearance or saline. Inhaled steroids are only used where there is also asthma or another reason.',
  warnings: ['If you need it more than usual, tell your care team.'],
  source: { label: 'BMJ Best Practice — bronchiectasis management approach', url: SOURCES.bmj } },
 inhaledAntibiotic: { key: 'inhaledAntibiotic', brand: 'Inhaled antibiotic', daily: true,
  summary: 'For people with Pseudomonas living in their lungs long term and frequent flare ups: nebulised colistin, gentamicin, tobramycin, or aztreonam, often in on and off cycles. Mostly used off label in bronchiectasis outside cystic fibrosis. Specialist led, never self started.',
  giving: 'Through a nebuliser, in the cycle on your own prescription. A common pattern is 28 days on, 28 days off.',
  warnings: ['Follow the cycle and cleaning instructions on your own prescription and the patient leaflet.'],
  source: { label: 'British Thoracic Society — guideline for bronchiectasis in adults', url: SOURCES.bts } },
 flareAntibiotic: { key: 'flareAntibiotic', brand: 'Flare up antibiotics', daily: true,
  summary: 'A course of about 14 days, chosen from your past sputum culture results. Common choices include amoxicillin, co amoxiclav, and doxycycline, with ciprofloxacin when Pseudomonas is involved. Severe flare ups may need antibiotics through a drip in hospital.',
  warnings: ['Finish the course unless your care team tells you otherwise.'],
  source: { label: 'British Thoracic Society — guideline for bronchiectasis in adults', url: SOURCES.bts } },
};

const MATCH: [RegExp, string][] = [
 [/brinsupri|brensocatib/i, 'brinsupri'], [/azithromycin|erythromycin|macrolide/i, 'macrolide'],
 [/inhaled antibiotic|colistin|gentamicin|tobramycin|aztreonam/i, 'inhaledAntibiotic'],
 [/saline/i, 'saline'], [/bronchodilator|salbutamol|albuterol/i, 'bronchodilator'],
];
/** The information block for a treatment, matched by name; undefined when the app has none. */
export function infoFor(name: string): TreatmentInfo | undefined {
 const hit = MATCH.find(([re]) => re.test(name));
 return hit ? TREATMENT_INFO[hit[1]] : undefined;
}
/** Information blocks for the person's own treatments, in their order, without duplicates. */
export function ownInfo(treatments: Pick<Treatment, 'name'>[]): TreatmentInfo[] {
 const seen = new Set<string>(); const out: TreatmentInfo[] = [];
 for (const t of treatments) { const i = infoFor(t.name); if (i && !seen.has(i.key)) { seen.add(i.key); out.push(i); } }
 return out;
}

/** Short name for reminders and lists: brand before the bracket; preset generic names in lower case. */
export function shortName(name: string) {
 const base = name.split(' (')[0]!.trim();
 const generic = PRESETS.some(p => p.name === name) && !/^Brinsupri/.test(name);
 return generic ? base.charAt(0).toLowerCase() + base.slice(1) : base;
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const weekday = (date: string) => new Date(`${date}T12:00:00`).getDay();

/** Where a cycling treatment is today: on or off, and which day of that phase. */
export function cyclePosition(t: Pick<Treatment, 'cycle'>, on = today()): { phase: 'on' | 'off'; day: number; length: number } | null {
 const c = t.cycle; if (!c || !c.start) return null;
 const period = c.on + c.off; const since = daysUntil(on, c.start);
 if (since < 0) return null;
 const k = since % period;
 return k < c.on ? { phase: 'on', day: k + 1, length: c.on } : { phase: 'off', day: k - c.on + 1, length: c.off };
}

/** Whether a treatment is scheduled on a date: interval, set weekdays, and on days of its cycle. */
export function scheduledOn(t: Pick<Treatment, 'days' | 'next' | 'weekdays' | 'cycle'>, date: string) {
 if (t.days <= 0) return false;
 const pos = cyclePosition(t, date); if (pos && pos.phase === 'off') return false;
 if (t.cycle?.start && daysUntil(date, t.cycle.start) < 0) return false;
 if (t.weekdays?.length) return t.weekdays.includes(weekday(date));
 if (t.days === 1) return true;
 const d = daysUntil(date, t.next); return d >= 0 && d % t.days === 0;
}
/** The next scheduled date on or after `from`. */
export function nextScheduled(t: Pick<Treatment, 'days' | 'next' | 'weekdays' | 'cycle'>, from = today()): string | null {
 if (t.days <= 0) return null;
 const start = !t.weekdays?.length && t.days > 1 && t.next > from ? t.next : from;
 for (let i = 0, d = start; i < 800; i++, d = addDays(d, 1)) if (scheduledOn(t, d)) return d;
 return null;
}

export type DueItem = { treatment: Treatment; date: string; due: boolean };
/** Every scheduled treatment due today or overdue first, then the next upcoming date of each other treatment. */
export function dueList(treatments: Treatment[], on = today()): DueItem[] {
 return treatments.filter(t => t.days > 0)
 .map(t => {
  const simple = t.days > 1 && !t.weekdays?.length && !t.cycle;
  const date = simple ? t.next : nextScheduled(t, on);
  return date ? { treatment: t, date, due: daysUntil(date, on) <= 0 } : null;
 })
 .filter((x): x is DueItem => Boolean(x))
 .sort((a, b) => Number(b.due) - Number(a.due) || a.date.localeCompare(b.date));
}

export function scheduleText(t: Pick<Treatment, 'days' | 'kind' | 'weekdays' | 'cycle'>) {
 const s = t.days === 0 ? 'use log only' : t.weekdays?.length ? `on ${t.weekdays.map(d => WEEKDAY_NAMES[d]).join(', ')}` : t.days === 1 ? 'daily' : `every ${t.days} days`;
 return t.cycle ? `${s}, ${t.cycle.on} days on, ${t.cycle.off} days off` : s;
}

/** Daily pill treatments shown in the check in, Brinsupri first. */
export function dailyPills(treatments: Treatment[]) {
 return treatments.filter(t => t.kind === 'Pill' && t.days > 0)
  .sort((a, b) => Number(infoFor(b.name)?.key === 'brinsupri') - Number(infoFor(a.name)?.key === 'brinsupri'));
}

/** One summary per tracked treatment for the doctor report: its own schedule, cycle day, logs and notes. */
export function treatmentSummaries(p: Profile, cutoff: string, on = today()) {
 return p.treatments.map(t => {
  const doses = t.history.filter(d => d.date >= cutoff).sort((a, b) => b.date.localeCompare(a.date));
  const notes = t.notes.filter(n => n.date >= cutoff).sort((a, b) => b.date.localeCompare(a.date));
  const pos = cyclePosition(t, on);
  return {
   id: t.id, name: t.name,
   schedule: `${t.dose || 'Dose not recorded'} · ${scheduleText(t)}${t.started ? ` · started ${t.started}` : ''}`,
   cycle: !pos ? '' : pos.phase === 'on' ? `Cycle: on day ${pos.day} of ${pos.length}` : `Cycle: off day ${pos.day} of ${pos.length}`,
   doses: doses.map(d => d.date),
   notes: notes.map(n => `${n.date}: ${n.text}`),
  };
 });
}

/** A new treatment from a preset: its usual schedule, set weekdays and a cycle starting on the start date. */
export function presetTreatment(name: string, on = today()): Treatment {
 const preset: Preset | undefined = PRESETS.find(t => t.name === name);
 return { id: id(), name, kind: preset?.kind ?? 'Custom', started: on, days: preset?.days ?? 1, next: on, dose: '', reminder: false, time: '09:00',
  ...(preset && 'weekdays' in preset ? { weekdays: [...preset.weekdays] } : {}),
  ...(preset && 'cycle' in preset ? { cycle: { ...preset.cycle, start: on } } : {}),
  notes: [], history: [] };
}

/** Record a dose on a date; a simple interval schedule (for example every 4 weeks) moves its next date on. Shared by Log treatment and the daily check in. */
export function logDose(t: Treatment, date: string): Treatment {
 if (t.history.some(h => h.date === date)) return t;
 const after = { ...t, history: [...t.history, { id: id(), date, site: '', effects: [] }] };
 const simple = t.days > 1 && !t.weekdays?.length && !t.cycle;
 return simple && date >= t.next ? { ...after, next: nextScheduled(t, addDays(date, 1)) ?? t.next } : after;
}

