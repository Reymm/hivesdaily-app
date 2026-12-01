import { addDays, daysUntil, id, today, type Profile, type Store, type Treatment } from './aerd-store';
import { PRESETS, SOURCES, type Preset } from './aerd-data';

/** Plain language treatment information for chronic hives. Education only; HivesDaily does not prescribe. */
export type TreatmentInfo = {
 key: string; brand: string; daily: boolean;
 summary: string; giving?: string;
 missed?: string; warnings: string[]; notes?: string[];
 source: { label: string; url: string };
};

export const TREATMENT_INFO: Record<string, TreatmentInfo> = {
 antihistamine: { key: 'antihistamine', brand: 'Antihistamines (cetirizine, levocetirizine, loratadine, desloratadine, fexofenadine, bilastine, rupatadine)', daily: true,
  summary: 'Second generation antihistamines are the first step for everyone with chronic hives. They block histamine, the main chemical behind the hives and the itch. If the standard dose is not enough, the international guideline says the dose can be raised up to four times the standard dose. When your doctor prescribes that, it is a normal, recommended step, not an overdose.',
  giving: 'Usually taken every day, not only on bad days, because steady dosing works better for chronic hives. Take the dose and times a day on your prescription.',
  warnings: ['Some people feel drowsy, especially at higher doses. Tell your doctor if it gets in the way.', 'Ask a pharmacist before adding any other antihistamine, sleep aid or allergy medicine.'],
  source: { label: 'International EAACI/GA²LEN/EuroGuiDerm/APAAACI urticaria guideline, Allergy (2022)', url: SOURCES.guideline } },
 h2: { key: 'h2', brand: 'Famotidine (H2 blocker)', daily: true,
  summary: 'A stomach acid medicine that blocks a different histamine receptor. Some doctors add it alongside antihistamines. The evidence for it in chronic hives is limited, and it is not one of the main steps in the international guideline.',
  warnings: ['Ask your pharmacist about other medicines you take.'],
  source: { label: 'International EAACI/GA²LEN/EuroGuiDerm/APAAACI urticaria guideline, Allergy (2022)', url: SOURCES.guideline } },
 montelukast: { key: 'montelukast', brand: 'Montelukast', daily: true,
  summary: 'An asthma and allergy tablet that some doctors add alongside antihistamines. The evidence for it in chronic hives is limited, and it is not one of the main steps in the international guideline.',
  warnings: ['Montelukast carries a warning about changes in mood, behaviour and sleep, such as nightmares. Tell your doctor about any change in how you feel.'],
  source: { label: 'International EAACI/GA²LEN/EuroGuiDerm/APAAACI urticaria guideline, Allergy (2022)', url: SOURCES.guideline } },
 xolair: { key: 'xolair', brand: 'Xolair (omalizumab)', daily: false,
  summary: 'An injection every 4 weeks. It lowers IgE, an antibody that helps switch on mast cells, the cells that release histamine. The international guideline recommends it as the next step when antihistamines, up to four times the dose, are not enough. It is approved for chronic hives in all six countries HivesDaily covers.',
  giving: 'An injection under the skin every 4 weeks. The first doses are usually given at a clinic; some people later give it at home.',
  warnings: ['A severe allergic reaction is rare but possible, which is why first doses are given where staff can watch you.', 'Tell your care team about any new swelling, rash or breathing trouble after a dose.'],
  source: { label: 'International EAACI/GA²LEN/EuroGuiDerm/APAAACI urticaria guideline, Allergy (2022)', url: SOURCES.guideline } },
 dupixent: { key: 'dupixent', brand: 'Dupixent (dupilumab)', daily: false,
  summary: 'An injection every 2 weeks that blocks two signals (IL-4 and IL-13) involved in allergic type inflammation. In the United States it was approved in April 2025 for people 12 and older whose chronic hives stay active despite antihistamines. Approval differs by country, so ask your specialist.',
  giving: 'An injection under the skin every 2 weeks, as prescribed.',
  warnings: ['Eye redness or irritation and injection site reactions can happen. Tell your care team about any new eye symptoms.'],
  source: { label: 'Regeneron — Dupixent FDA approval for chronic spontaneous urticaria, Apr 18, 2025', url: SOURCES.dupixentUs } },
 rhapsido: { key: 'rhapsido', brand: 'Rhapsido (remibrutinib)', daily: true,
  summary: 'A tablet taken twice a day. It blocks BTK, an enzyme inside mast cells, so they release less histamine. It is for adults whose chronic hives stay active despite antihistamines. The United States approved it in September 2025; approval in other countries differs.',
  giving: 'Usually 25 mg twice a day, as prescribed.',
  warnings: ['Small bleeds or bruising in the skin can happen. Tell your care team if you bruise easily or take a blood thinner.'],
  source: { label: 'Novartis — Rhapsido FDA approval, Sep 30, 2025', url: SOURCES.rhapsidoUs } },
 ciclosporin: { key: 'ciclosporin', brand: 'Ciclosporin (cyclosporine)', daily: true,
  summary: 'A medicine that calms the immune system. The international guideline lists it for chronic hives that do not settle with antihistamines and omalizumab. It is specialist led and used off label in many countries.',
  warnings: ['It needs regular blood pressure and kidney checks.', 'It interacts with many medicines and with grapefruit. Ask your pharmacist before starting anything new.'],
  source: { label: 'International EAACI/GA²LEN/EuroGuiDerm/APAAACI urticaria guideline, Allergy (2022)', url: SOURCES.guideline } },
 steroid: { key: 'steroid', brand: 'Steroid courses (prednisone or prednisolone)', daily: false,
  summary: 'A short course of steroid tablets is sometimes used for a bad flare. The international guideline advises short courses only, up to about 10 days, and not long term use, because of side effects.',
  warnings: ['Take the course exactly as prescribed. Tell your doctor if you need courses often, because that is a sign to review your treatment.'],
  source: { label: 'International EAACI/GA²LEN/EuroGuiDerm/APAAACI urticaria guideline, Allergy (2022)', url: SOURCES.guideline } },
};

const MATCH: [RegExp, string][] = [
 [/cetirizine|levocetirizine|loratadine|desloratadine|fexofenadine|bilastine|rupatadine|antihistamine/i, 'antihistamine'],
 [/famotidine|h2 blocker/i, 'h2'], [/montelukast/i, 'montelukast'],
 [/xolair|omalizumab/i, 'xolair'], [/dupixent|dupilumab/i, 'dupixent'], [/rhapsido|remibrutinib/i, 'rhapsido'],
 [/ciclosporin|cyclosporine/i, 'ciclosporin'], [/prednisone|prednisolone|steroid/i, 'steroid'],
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

/** Short name for reminders and lists: the name before any bracket (brand or generic, as written). */
export function shortName(name: string) {
 return name.split(' (')[0]!.trim();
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
  const date = nextDue(t, on);
  return date ? { treatment: t, date, due: daysUntil(date, on) <= 0 } : null;
 })
 .filter((x): x is DueItem => Boolean(x))
 .sort((a, b) => Number(b.due) - Number(a.due) || a.date.localeCompare(b.date));
}

export function scheduleText(t: Pick<Treatment, 'days' | 'kind' | 'weekdays' | 'cycle'> & { perDay?: number | undefined }) {
 const base = t.days === 0 ? 'use log only' : t.weekdays?.length ? `on ${t.weekdays.map(d => WEEKDAY_NAMES[d]).join(', ')}` : t.days === 1 ? 'daily' : t.days === 28 ? 'every 4 weeks' : t.days === 14 ? 'every 2 weeks' : `every ${t.days} days`;
 const s = t.days > 0 && t.perDay && t.perDay > 1 ? `${base}, ${t.perDay} times a day` : base;
 return t.cycle ? `${s}, ${t.cycle.on} days on, ${t.cycle.off} days off` : s;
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
   /** The same line as parts, each translated on its own (the dose text is the person's own words). */
   scheduleParts: [t.dose || 'Dose not recorded', scheduleText(t), ...(t.started ? [`started ${t.started}`] : [])],
   cycle: !pos ? '' : pos.phase === 'on' ? `Cycle: on day ${pos.day} of ${pos.length}` : `Cycle: off day ${pos.day} of ${pos.length}`,
   doses: dosesPerDay(t) > 1 ? [...new Set(doses.map(d => d.date))].map(d => `${d} (${dosesOn(t, d)} of ${dosesPerDay(t)})`) : doses.map(d => d.date),
   notes: notes.map(n => `${n.date}: ${n.text}`),
  };
 });
}

/** Reminders start on for every new treatment with a schedule (owner decision, Nov 30, 2026), at this time. Existing treatments keep their own setting. */
export const DEFAULT_REMINDER_TIME = '09:00';
/** A new treatment from a preset: its kind, usual interval and times a day, reminder on. Hives presets carry no weekdays or cycles. */
export function presetTreatment(name: string, on = today()): Treatment {
 const preset: Preset | undefined = PRESETS.find(t => t.name === name);
 return { id: id(), name, kind: preset?.kind ?? 'Custom', started: on, days: preset?.days ?? 1, next: on, dose: '', reminder: (preset?.days ?? 1) > 0, time: DEFAULT_REMINDER_TIME,
  ...(preset && 'perDay' in preset ? { perDay: preset.perDay } : {}),
  notes: [], history: [] };
}

/** Record a dose on a date; a simple interval schedule (for example every 4 weeks) moves its next date on. Shared by Log treatment and the daily check in. */
/** An interval treatment (every N days, no weekdays or cycle, e.g. Xolair every 4 weeks) keeps its next date in `next`. */
export function isIntervalTreatment(t: Pick<Treatment, 'days' | 'weekdays' | 'cycle'>) { return t.days > 1 && !t.weekdays?.length && !t.cycle; }

type DoseShape = Pick<Treatment, 'days' | 'weekdays' | 'cycle'> & { perDay?: number | undefined };
/** Doses a day: perDay for a scheduled day by day treatment (daily, set weekdays, cycles); always 1 for interval and log only. */
export function dosesPerDay(t: DoseShape) { return t.days > 0 && !isIntervalTreatment(t) ? Math.min(6, Math.max(1, t.perDay ?? 1)) : 1; }
const toHm = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
/** Default dose times: the first at `first`, the rest spread evenly over the next 12 hours (2 a day: 09:00 and 21:00; 4 a day: 09:00, 13:00, 17:00, 21:00). */
export function defaultDoseTimes(first: string, n: number): string[] {
 const [h, m] = (first || '09:00').split(':').map(Number); const start = (h ?? 9) * 60 + (m ?? 0);
 return Array.from({ length: n }, (_, i) => toHm(n === 1 ? start : start + Math.round((i * 720) / (n - 1))));
}
/** Each dose's reminder time, first dose first. Saved times are used when they match the doses a day; the first always follows `time`. */
export function doseTimes(t: DoseShape & Pick<Treatment, 'time'> & { times?: string[] | undefined }): string[] {
 const n = dosesPerDay(t);
 if (t.times?.length === n) return [t.time || t.times[0]!, ...t.times.slice(1)];
 return defaultDoseTimes(t.time, n);
}
/** The treatment with new dose times; `time` stays the first dose so older code and backups keep working. */
export function withDoseTimes(t: Treatment, times: string[]): Treatment {
 const n = dosesPerDay(t);
 if (n === 1) { const { times: _drop, ...rest } = t; return { ...rest, time: times[0] ?? t.time }; }
 return { ...t, time: times[0] ?? t.time, times: times.slice(0, n) };
}
/** Which of the day's doses are logged on a date (older logs without a slot count in the order they were logged). */
export function slotsOn(t: Pick<Treatment, 'history'>, date: string): number[] {
 return t.history.filter(h => h.date === date).map((h, i) => h.slot ?? i);
}
/** How many doses are logged on a date. */
export function dosesOn(t: Pick<Treatment, 'history'>, date: string) { return t.history.filter(h => h.date === date).length; }
/** The first dose of the day not logged yet, or null when every dose of the day is logged. */
export function nextSlot(t: DoseShape & Pick<Treatment, 'history'>, date: string): number | null {
 const taken = new Set(slotsOn(t, date));
 for (let s = 0; s < dosesPerDay(t); s++) if (!taken.has(s)) return s;
 return null;
}

/** The date a treatment is next due. Interval treatments use their saved next date; others skip today once every dose of today is logged. */
export function nextDue(t: Pick<Treatment, 'days' | 'next' | 'weekdays' | 'cycle' | 'history'> & { perDay?: number | undefined }, on = today()): string | null {
 if (t.days <= 0) return null;
 if (isIntervalTreatment(t)) return t.next || on;
 return nextScheduled(t, dosesOn(t, on) >= dosesPerDay(t) ? addDays(on, 1) : on);
}
/**
 * The treatment after logging a dose on `date`. One function for the dose form preview, its save and the check in,
 * so the next date the form shows is the next date that is saved. A dose already logged is not logged twice:
 * once a day treatments log one dose per date, as before; a treatment taken N times a day logs up to N, each in
 * its own slot (`slot`, or the first free one).
 * An interval treatment moves to the next slot after the logged date when the dose is on or after its due date;
 * `nextOverride` is a next date the person typed in the form.
 */
export function logDose(t: Treatment, date: string, logId: string = id(), nextOverride?: string, slot?: number): Treatment {
 const n = dosesPerDay(t);
 let after: Treatment = t;
 if (n === 1) { if (!t.history.some(h => h.date === date)) after = { ...t, history: [...t.history, { id: logId, date, site: '', effects: [] }] }; }
 else {
  const taken = new Set(slotsOn(t, date));
  const s = slot ?? nextSlot(t, date);
  if (s !== null && s < n && !taken.has(s)) after = { ...t, history: [...t.history, { id: logId, date, site: '', effects: [], slot: s }] };
 }
 if (!isIntervalTreatment(t)) return after;
 if (nextOverride) return { ...after, next: nextOverride };
 if (after === t) return t;
 return date >= t.next ? { ...after, next: nextScheduled(t, addDays(date, 1)) ?? t.next } : after;
}
/**
 * Set exactly which of the day's doses are logged on a date: adds the missing ones and removes the ones
 * no longer ticked. Used by the daily check in, so un-ticking a treatment removes its dose (M5).
 * Removing an interval dose that had moved the next date puts the next date back to that day, because
 * the dose is due again.
 */
export function setDosesOn(t: Treatment, date: string, slots: readonly number[]): Treatment {
 const n = dosesPerDay(t);
 const want = new Set(slots.filter(s => s >= 0 && s < n));
 const onDate = t.history.filter(h => h.date === date).map((h, i) => ({ h, slot: h.slot ?? i }));
 const drop = new Set(onDate.filter(x => !want.has(x.slot)).map(x => x.h.id));
 let out: Treatment = drop.size ? { ...t, history: t.history.filter(h => !drop.has(h.id)) } : t;
 if (drop.size && isIntervalTreatment(t) && !out.history.some(h => h.date === date) && t.next > date && daysUntil(t.next, date) <= t.days) out = { ...out, next: date };
 const have = new Set(onDate.filter(x => want.has(x.slot)).map(x => x.slot));
 for (const s of [...want].sort((a, b) => a - b)) if (!have.has(s)) out = logDose(out, date, id(), undefined, n > 1 ? s : undefined);
 return out;
}
/** Doses logged on a date for every antihistamine treatment, the count the check in shows and saves. */
export function antihistamineDosesOn(treatments: Treatment[], date: string) {
 return treatments.filter(t => infoFor(t.name)?.key === 'antihistamine').reduce((n, t) => n + dosesOn(t, date), 0);
}
/** True when the person tracks at least one antihistamine with a schedule, so the check in counts its logged doses instead of asking. */
export function tracksAntihistamine(treatments: Pick<Treatment, 'name' | 'days'>[]) { return treatments.some(t => t.days > 0 && infoFor(t.name)?.key === 'antihistamine'); }

/** Schedule fields a person can change after creating a treatment. */
export type SchedulePatch = Partial<Pick<Treatment, 'days' | 'weekdays' | 'perDay' | 'cycle' | 'kind'>>;
/**
 * The treatment with a new schedule. Logged doses, notes, name, dose text and the reminder switch never change (M15).
 * Moving to an interval schedule starts its next date today unless a later one is saved; doses a day and their
 * times follow the new schedule.
 */
export function changeSchedule(t: Treatment, patch: SchedulePatch, on = today()): Treatment {
 const merged: Treatment = { ...t, ...patch };
 const out: Treatment = { ...merged };
 if (!out.weekdays?.length) delete out.weekdays;
 if (!out.cycle) delete out.cycle;
 if (isIntervalTreatment(out) && !isIntervalTreatment(t) && (!out.next || out.next < on)) out.next = on;
 const n = out.days > 0 && !isIntervalTreatment(out) ? Math.min(6, Math.max(1, out.perDay ?? 1)) : 1;
 if (n === 1) delete out.perDay; else out.perDay = n;
 const old = doseTimes(t);
 return withDoseTimes(out, n === old.length ? old : defaultDoseTimes(old[0] ?? t.time, n));
}

/**
 * Repairs a next date saved in the past by an older build. When a dose was logged on or after that date, the
 * stored date is stale: it rolls forward on the treatment's own rhythm from the last logged dose. When nothing
 * was logged since, the dose really is overdue and the date is kept so the card can say so plainly.
 */
export function repairStaleNext(t: Treatment, on = today()): Treatment {
 if (!isIntervalTreatment(t) || !t.next || t.next >= on) return t;
 const last = t.history.reduce<string>((m, h) => h.date > m ? h.date : m, '');
 if (!last || last < t.next) return t;
 const next = addDays(last, t.days);
 return next === t.next ? t : { ...t, next };
}
/** True when a scheduled interval dose is past its date with nothing logged for it. */
export function isOverdue(t: Pick<Treatment, 'days' | 'next' | 'weekdays' | 'cycle' | 'history'>, on = today()) {
 return isIntervalTreatment(t) && Boolean(t.next) && t.next < on;
}
/** Every profile's stale next dates repaired (see repairStaleNext); the same store object when nothing changed. */
export function repairStaleDates(store: Store, on = today()): Store {
 let changed = false;
 const profiles = store.profiles.map(p => { const treatments = p.treatments.map(t => { const r = repairStaleNext(t, on); if (r !== t) changed = true; return r; }); return changed ? { ...p, treatments } : p; });
 return changed ? { ...store, profiles } : store;
}
