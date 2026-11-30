import { DISCLAIMER, IDX } from './aerd-data';
import { exportFile } from './aerd-export';
import { addDays, controlTotal, dailyActivity, emergencySwelling, today, uas7, type Check, type Profile } from './aerd-store';
import { treatmentSummaries } from './aerd-treatments';
import { formatNumber, translate } from './aerd-language';

/** Twelve back to back weeks ending today, newest first: each week's UAS7, or how many days were logged. */
export function weeklyScores(checks: Check[], on = today(), weeks = 12) {
 return Array.from({ length: weeks }, (_, i) => uas7(checks, addDays(on, -7 * i)))
  .filter(w => w.days > 0)
  .map(w => ({ ...w, text: w.partial ? `${w.from} to ${w.to}: ${w.score} so far, ${w.days} of 7 days logged (partial)` : `${w.from} to ${w.to}: ${w.score} of 42, ${w.band}` }));
}

/** Everything the doctor report shows, computed once for the screen and the PDF. Our own words, never a diagnosis. */
export function reportSummary(p: Profile, on = today()) {
 const cutoff = addDays(on, -89); const yearAgo = addDays(on, -365);
 const checks = p.checks.filter(c => c.date >= cutoff && c.date <= on);
 const avg = (f: (c: Check) => number) => checks.length ? checks.reduce((s, c) => s + f(c), 0) / checks.length : null;
 const swelling = checks.filter(c => (c.values[IDX.swelling] ?? 0) === 1);
 const sites = new Map<string, number>(); for (const c of swelling) for (const s of c.swelling) sites.set(s, (sites.get(s) ?? 0) + 1);
 const triggers = new Map<string, number>(); for (const c of checks) for (const t of c.triggers) triggers.set(t, (triggers.get(t) ?? 0) + 1);
 const flaresYear = p.flares.filter(f => f.date > yearAgo);
 const flares90 = p.flares.filter(f => f.date >= cutoff).sort((a, b) => b.date.localeCompare(a.date));
 return {
  cutoff, checks,
  current: uas7(p.checks, on),
  weeks: weeklyScores(p.checks, on),
  activity: avg(c => dailyActivity(c.values)),
  sleep: avg(c => c.values[IDX.sleep] ?? 0),
  antihistamine: avg(c => c.values[IDX.antihistamine] ?? 0),
  swellingDays: swelling.length,
  throatDays: swelling.filter(c => emergencySwelling(c.swelling)).length,
  swellingSites: [...sites.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} ${n}`).join(', '),
  triggers: [...triggers.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(', '),
  controls: [...p.controls].filter(c => c.date >= yearAgo).sort((a, b) => b.date.localeCompare(a.date)).map(c => `${c.date}: ${controlTotal(c)} of 16`),
  flareCount: flaresYear.length,
  flares: flares90.map(f => `${f.date}: ${[f.symptoms.join(', '), f.antibiotic, f.care.join(', '), f.note].filter(Boolean).join('; ') || 'no details'}`),
  treatments: treatmentSummaries(p, cutoff, on),
 };
}
export function lastCheck(checks: Check[]) { return [...checks].sort((a, b) => b.date.localeCompare(a.date))[0]; }

/** Emergency card lines, shared by the on screen card and the saved image. */
export function emergencyLines(p: { name: string; contact: string; specialist: string; allergies: string; epinephrine?: boolean; treatments: { name: string; kind: string }[] }) {
 const treatments = p.treatments.map(t => t.name).join(', ');
 return [['Diagnosis', 'Chronic spontaneous urticaria (chronic hives)'], ['Name', p.name || 'Not set'], ['Carries an epinephrine auto-injector', p.epinephrine ? 'Yes' : 'No'], ['Current treatments', treatments || 'Not set'], ['Allergies', p.allergies || 'Not set'], ['Specialist', p.specialist || 'Not set'], ['Emergency contact', p.contact || 'Not set']] as const;
}

export async function doctorReport(p: Profile) {
 const locale = p.readingLanguage ?? 'en-CA'; const one = (value: number | null) => value === null ? '—' : formatNumber(value, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
 const { jsPDF } = await import('jspdf'); const pdf = new jsPDF(); let y = 18;
 const line = (text: string, size = 10) => { pdf.setFontSize(size); const lines: string[] = pdf.splitTextToSize(translate(text, locale), 174); for (const l of lines) { if (y > 278) { pdf.addPage(); y = 18; } pdf.text(l, 18, y); y += size * .48; } y += 3; };
 const r = reportSummary(p);
 line('HivesDaily | Doctor summary', 20); line(`${p.name || 'Local profile'} | ${today()} | Last 90 days`); line(`Diagnosed: ${p.year || 'Not recorded'} | Specialist: ${p.specialist || 'Not recorded'}`);
 line('Weekly hive scores (UAS7), last 12 weeks', 13); line(`${r.checks.length} check ins in the last 90 days. Each week adds up the daily hives (0 to 3) and itch (0 to 3) answers, 0 to 42. A week with missing days is marked partial.`);
 line(r.weeks.map(w => w.text).join('; ') || 'None recorded');
 line('Daily averages, last 90 days', 13); line(`Hive activity: ${one(r.activity)} of 6. Sleep disturbed by itch: ${one(r.sleep)} of 3. Antihistamine doses a day: ${one(r.antihistamine)}.`);
 line('Swelling (angioedema), last 90 days', 13); line(`${r.swellingDays} days with swelling in the last 90 days${r.swellingSites ? ` (${r.swellingSites})` : ''}. Throat or tongue: ${r.throatDays} days.`);
 line('Possible triggers ticked, last 90 days', 13); line(r.triggers || 'None recorded');
 line('Monthly control checks, last 12 months', 13); line(r.controls.join('; ') || 'None recorded'); line('Four questions in our own words, each 0 to 4, higher means better controlled.', 8);
 line('Flare ups, last 12 months', 13); line(`${r.flareCount} logged flare ups in the last 12 months.`); if (r.flares.length) line(`Logged in the last 90 days: ${r.flares.join('; ')}`);
 line('Treatments', 13); if (!r.treatments.length) line('None recorded');
 for (const t of r.treatments) { line(t.name, 11); line(`Schedule: ${t.schedule}`); if (t.cycle) line(t.cycle); line(`Logs, last 90 days: ${t.doses.join('; ') || 'None recorded'}`); line(`Side effect notes, last 90 days: ${t.notes.join('; ') || 'None recorded'}`); }
 line(DISCLAIMER, 8); await exportFile(pdf.output('blob'), 'HivesDaily-doctor-report.pdf', 'application/pdf');
}
