import { DISCLAIMER, IDX } from './aerd-data';
import { exportFile } from './aerd-export';
import { addDays, answer, averageAnswer, controlTotal, emergencySwelling, today, weekView, type Check, type Flare, type Profile, type Reaction } from './aerd-store';
import { treatmentSummaries } from './aerd-treatments';
import { formatNumber, translate } from './aerd-language';

/** Twelve back to back weeks ending today, newest first, each from your own logs only: days logged and the average hives and itch answers. No total, no bands. */
export function weeklyViews(checks: Check[], on = today(), weeks = 12) {
 return Array.from({ length: weeks }, (_, i) => weekView(checks, addDays(on, -7 * i))).filter(w => w.days > 0);
}
/** One week on one line; `num` formats the averages for the reading language. */
export function weekText(w: { from: string; to: string; days: number; hives: number | null; itch: number | null }, num: (x: number | null) => string) {
 return `${w.from} to ${w.to}: ${w.days} of 7 days logged, average hives ${num(w.hives)} of 3, average itch ${num(w.itch)} of 3`;
}

/** True when a reaction was a swelling episode or listed swelling. */
export const isSwellingReaction = (r: Pick<Reaction, 'type' | 'symptoms'>) => r.type === 'Swelling episode' || r.symptoms.includes('Swelling');
/** Counts as [name, n], most first, for lists that are translated name by name. */
const ranked = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);
/** "Name n, Name n" with each name translated on its own, so app labels read in French and counts stay exact. */
export function countsText(list: readonly (readonly [string, number])[], tr: (s: string) => string = s => s) { return list.map(([s, n]) => `${tr(s)} ${n}`).join(', '); }
/** A flare as app text items (translated one by one) plus the person's own note (never translated). */
export function flareItems(f: Pick<Flare, 'symptoms' | 'antibiotic' | 'care'>) { return [...f.symptoms, ...(f.antibiotic ? [f.antibiotic] : []), ...f.care]; }

/** Days with swelling between two dates (inclusive): from the check-in, a swelling reaction or a flare up with swelling, once per day (M6). */
export function swellingDays(p: Pick<Profile, 'checks' | 'reactions' | 'flares'>, from: string, to = today()) {
 const inRange = (d: string) => d >= from && d <= to;
 return new Set([...p.checks.filter(c => inRange(c.date) && answer(c, IDX.swelling) === 1).map(c => c.date), ...p.reactions.filter(r => inRange(r.date) && isSwellingReaction(r)).map(r => r.date), ...p.flares.filter(f => inRange(f.date) && f.symptoms.includes('Swelling')).map(f => f.date)]).size;
}
/** Everything the doctor report shows, computed once for the screen and the PDF. Our own words, never a diagnosis. */
export function reportSummary(p: Profile, on = today()) {
 const cutoff = addDays(on, -89); const yearAgo = addDays(on, -365);
 const checks = p.checks.filter(c => c.date >= cutoff && c.date <= on);
 // Averages only over check-ins where that question was answered (M3).
 const avg = (f: (c: Check) => number | null) => { const xs = checks.map(f).filter((x): x is number => x !== null); return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null; };
 const swellingChecks = checks.filter(c => answer(c, IDX.swelling) === 1);
 const reactions = p.reactions.filter(r => r.date >= cutoff && r.date <= on).sort((a, b) => b.date.localeCompare(a.date));
 const swellingReactions = reactions.filter(isSwellingReaction);
 const flares90 = p.flares.filter(f => f.date >= cutoff && f.date <= on).sort((a, b) => b.date.localeCompare(a.date));
 // Swelling from the check-in, a logged reaction or a flare up all count, once per day (M6).
 const swellingDates = new Set([...swellingChecks.map(c => c.date), ...swellingReactions.map(r => r.date), ...flares90.filter(f => f.symptoms.includes('Swelling')).map(f => f.date)]);
 const throatDates = new Set([...swellingChecks.filter(c => emergencySwelling(c.swelling)).map(c => c.date), ...swellingReactions.filter(r => emergencySwelling(r.sites ?? [])).map(r => r.date)]);
 const sites = new Map<string, number>(); for (const x of [...swellingChecks.map(c => c.swelling), ...swellingReactions.map(r => r.sites ?? [])]) for (const s of x) sites.set(s, (sites.get(s) ?? 0) + 1);
 const triggers = new Map<string, number>(); for (const c of checks) for (const t of c.triggers) triggers.set(t, (triggers.get(t) ?? 0) + 1);
 const flaresYear = p.flares.filter(f => f.date > yearAgo);
 const swellingSiteCounts = ranked(sites); const triggerCounts = ranked(triggers);
 return {
  cutoff, checks,
  current: weekView(p.checks, on),
  weeks: weeklyViews(p.checks, on),
  hives: averageAnswer(checks, IDX.hives),
  itch: averageAnswer(checks, IDX.itch),
  sleep: avg(c => answer(c, IDX.sleep)),
  antihistamine: avg(c => answer(c, IDX.antihistamine)),
  swellingDays: swellingDates.size,
  throatDays: throatDates.size,
  swellingSiteCounts, triggerCounts,
  swellingSites: countsText(swellingSiteCounts),
  triggers: countsText(triggerCounts),
  controls: [...p.controls].filter(c => c.date >= yearAgo).sort((a, b) => b.date.localeCompare(a.date)).map(c => `${c.date}: ${controlTotal(c)} of 16`),
  flareCount: flaresYear.length,
  flareRows: flares90.map(f => ({ date: f.date, items: flareItems(f), note: f.note })),
  flares: flares90.map(f => `${f.date}: ${[f.symptoms.join(', '), f.antibiotic, f.care.join(', '), f.note].filter(Boolean).join('; ') || 'no details'}`),
  reactions: reactions.map(r => ({ date: r.date, type: r.type, symptoms: r.symptoms, sites: r.sites ?? [], cause: r.cause, detail: r.detail, duration: r.duration, note: r.note })),
  treatments: treatmentSummaries(p, cutoff, on),
 };
}
/** "N check-ins in the last 90 days…", with "1 check-in" for one. */
export function checkInsLine(n: number) { return n === 1 ? '1 check-in in the last 90 days. Each week shows the days you logged and the average of your hives and itch answers on those days.' : `${n} check-ins in the last 90 days. Each week shows the days you logged and the average of your hives and itch answers on those days.`; }
/** One reaction on one line: date, what happened, symptoms and where, cause, how long; app labels translated, the person's own words kept. */
export function reactionText(x: { date: string; type: string; symptoms: string[]; sites: string[]; cause: string; detail: string; duration: string; note: string }, tr: (s: string) => string = s => s) {
 return [`${x.date}: ${tr(x.type)}`, x.symptoms.map(tr).join(', '), x.sites.length ? `${tr('Where: ')}${x.sites.map(tr).join(', ')}` : '', `${tr(x.cause)}${x.detail ? `: ${x.detail}` : ''}`, tr(x.duration), x.note].filter(Boolean).join(' · ');
}
export function lastCheck(checks: Check[]) { return [...checks].sort((a, b) => b.date.localeCompare(a.date))[0]; }

/** Emergency card values that are app text (translated for the reader); everything else is the person's own words. */
export const EMERGENCY_FIXED_VALUES: ReadonlySet<string> = new Set(['Chronic spontaneous urticaria (chronic hives)', 'Yes', 'No', 'Not set']);
/** Emergency card lines, shared by the on screen card and the saved image. */
export function emergencyLines(p: { name: string; contact: string; specialist: string; allergies: string; epinephrine?: boolean; treatments: { name: string; kind: string }[] }) {
 const treatments = p.treatments.map(t => t.name).join(', ');
 return [['Diagnosis', 'Chronic spontaneous urticaria (chronic hives)'], ['Name', p.name || 'Not set'], ['Carries an epinephrine auto-injector', p.epinephrine ? 'Yes' : 'No'], ['Current treatments', treatments || 'Not set'], ['Allergies', p.allergies || 'Not set'], ['Specialist', p.specialist || 'Not set'], ['Emergency contact', p.contact || 'Not set']] as const;
}

export async function doctorReport(p: Profile) {
 const locale = p.readingLanguage ?? 'en-CA'; const one = (value: number | null) => value === null ? '—' : formatNumber(value, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
 const { jsPDF } = await import('jspdf'); const pdf = new jsPDF(); let y = 18;
 const line = (text: string, size = 10) => { pdf.setFontSize(size); const lines: string[] = pdf.splitTextToSize(translate(text, locale), 174); for (const l of lines) { if (y > 278) { pdf.addPage(); y = 18; } pdf.text(l, 18, y); y += size * .48; } y += 3; };
 const r = reportSummary(p); const tr = (x: string) => translate(x, locale);
 const list = (xs: string[]) => xs.map(tr).join(', ');
 line('HivesDaily | Doctor summary', 20); line(`${p.name || tr('Local profile')} | ${today()} | Last 90 days`); line(`Diagnosed: ${p.year || tr('Not recorded')} | Specialist: ${p.specialist || tr('Not recorded')}`);
 line('Your weeks, last 12 weeks', 13); line(checkInsLine(r.checks.length));
 line(r.weeks.map(w => tr(weekText(w, one))).join('; ') || 'None recorded');
 line('Daily averages, last 90 days', 13); line(`Hives: ${one(r.hives)} of 3. Itch: ${one(r.itch)} of 3. Sleep disturbed by itch: ${one(r.sleep)} of 3. Antihistamine doses a day: ${one(r.antihistamine)}.`);
 line('Swelling (angioedema), last 90 days', 13); line(`${r.swellingDays} days with swelling in the last 90 days${r.swellingSiteCounts.length ? ` (${countsText(r.swellingSiteCounts, tr)})` : ''}. Throat or tongue: ${r.throatDays} days.`); line('Counts swelling from daily check-ins, logged reactions and flare ups, once per day.', 8);
 line('Possible triggers ticked, last 90 days', 13); line(countsText(r.triggerCounts, tr) || 'None recorded');
 line('Monthly control checks, last 12 months', 13); line(r.controls.join('; ') || 'None recorded'); line('Four questions in our own words, each 0 to 4, higher means better controlled.', 8);
 line('Flare ups, last 12 months', 13); line(`${r.flareCount} logged flare ups in the last 12 months.`); if (r.flareRows.length) line(`Logged in the last 90 days: ${r.flareRows.map(f => `${f.date}: ${[list(f.items), f.note].filter(Boolean).join('; ') || tr('no details')}`).join('; ')}`);
 line('Reactions, last 90 days', 13); if (!r.reactions.length) line('None recorded');
 for (const x of r.reactions) line(reactionText(x, tr));
 line('Treatments', 13); if (!r.treatments.length) line('None recorded');
 for (const t of r.treatments) { line(t.name, 11); line(`Schedule: ${t.scheduleParts.map(tr).join(' · ')}`); if (t.cycle) line(t.cycle); line(`Logs, last 90 days: ${t.doses.join('; ') || 'None recorded'}`); line(`Side effect notes, last 90 days: ${t.notes.join('; ') || 'None recorded'}`); }
 line(DISCLAIMER, 8); await exportFile(pdf.output('blob'), 'HivesDaily-doctor-report.pdf', 'application/pdf');
}
