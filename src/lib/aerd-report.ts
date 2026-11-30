import { CHECK_FIELDS, DISCLAIMER, IDX, SYMPTOM_FIELDS } from './aerd-data';
import { exportFile } from './aerd-export';
import { addDays, flareWatchDates, monthlyScore, today, type Check, type Profile } from './aerd-store';
import { treatmentSummaries } from './aerd-treatments';
import { formatNumber, translate } from './aerd-language';

/** Everything the doctor report shows, computed once for the screen and the PDF. */
export function reportSummary(p: Profile, on = today()) {
 const cutoff = addDays(on, -90); const yearAgo = addDays(on, -365);
 const checks = p.checks.filter(c => c.date >= cutoff);
 const avg = (i: number) => checks.length ? checks.reduce((s, c) => s + (c.values[i] ?? 0), 0) / checks.length : null;
 const symptoms = SYMPTOM_FIELDS.map(i => ({ label: CHECK_FIELDS[i]!.label.replace(' today', ''), average: avg(i), max: CHECK_FIELDS[i]!.options.length - 1 }));
 const clearanceDays = checks.filter(c => (c.values[IDX.clearance] ?? 0) > 0).length;
 const methods = [...new Set(checks.filter(c => (c.values[IDX.clearance] ?? 0) > 0).map(c => CHECK_FIELDS[IDX.method]!.options[c.values[IDX.method] ?? 0]))];
 const courseDays = checks.filter(c => c.values[IDX.antibiotics] === 2).length;
 const flaresYear = p.flares.filter(f => f.date > yearAgo);
 const flares90 = p.flares.filter(f => f.date >= cutoff).sort((a, b) => b.date.localeCompare(a.date));
 return {
  cutoff, checks, symptoms, monthly: monthlyScore(checks, on.slice(0, 7)),
  clearance: `${clearanceDays} of ${checks.length} check in days with clearance done${methods.length ? ` (${methods.join(', ')})` : ''}. Plan: ${p.clearance.method || 'method not set'}, ${p.clearance.timesPerDay} times a day, ${p.clearance.minutes} minutes.`,
  antibiotics: `${courseDays} check in days on a flare up antibiotic course; ${flaresYear.filter(f => f.antibiotic).length} logged flare ups with an antibiotic started in the last 12 months.`,
  flareCount: flaresYear.length,
  watchAlerts: flareWatchDates(p.checks, cutoff, on).length,
  flares: flares90.map(f => `${f.date}: ${[f.symptoms.join(', '), f.antibiotic, f.care.join(', '), f.note].filter(Boolean).join('; ') || 'no details'}`),
  treatments: treatmentSummaries(p, cutoff, on),
 };
}
export function lastCheck(checks: Check[]) { return [...checks].sort((a, b) => b.date.localeCompare(a.date))[0]; }

/** Emergency card lines, shared by the on screen card and the saved image. */
export function emergencyLines(p: { name: string; contact: string; specialist: string; allergies: string; clearance: { method: string }; treatments: { name: string; kind: string }[] }) {
 const regular = p.treatments.filter(t => t.kind === 'Inhaler' || t.kind === 'Nebuliser').map(t => t.name).join(', ');
 const antibiotics = p.treatments.filter(t => /azithromycin|erythromycin|macrolide|antibiotic|colistin|gentamicin|tobramycin|aztreonam/i.test(t.name)).map(t => t.name).join(', ');
 return [['Diagnosis', 'Bronchiectasis (not caused by cystic fibrosis)'], ['Name', p.name || 'Not set'], ['Clearance method', p.clearance.method || 'Not set'], ['Regular inhalers and nebulisers', regular || 'Not set'], ['Long term antibiotics', antibiotics || 'None recorded'], ['Allergies', p.allergies || 'Not set'], ['Specialist', p.specialist || 'Not set'], ['Emergency contact', p.contact || 'Not set']] as const;
}

export async function doctorReport(p: Profile) {
 const locale = p.readingLanguage ?? 'en-CA'; const average = (value: number) => formatNumber(value, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
 const { jsPDF } = await import('jspdf'); const pdf = new jsPDF(); let y = 18;
 const line = (text: string, size = 10) => { pdf.setFontSize(size); const lines: string[] = pdf.splitTextToSize(translate(text, locale), 174); for (const l of lines) { if (y > 278) { pdf.addPage(); y = 18; } pdf.text(l, 18, y); y += size * .48; } y += 3; };
 const r = reportSummary(p);
 line('BroncDaily | Doctor summary', 20); line(`${p.name || 'Local profile'} | ${today()} | Last 90 days`); line(`Diagnosed: ${p.year || 'Not recorded'} | Specialist: ${p.specialist || 'Not recorded'}`);
 line('Flare ups', 13); line(`${r.flareCount} logged flare ups in the last 12 months. ${r.watchAlerts} flare up watch alerts in the last 90 days (three or more symptoms worse than usual for two days).`); if (r.flares.length) line(r.flares.join('; '));
 line('Symptoms and scores', 13); line(`${r.checks.length} check-ins. Monthly symptom score: ${r.monthly ?? 'Not yet available'}/100 this month. Our own personal tracking score; higher means better. Not a clinical questionnaire.`);
 if (r.checks.length) line(r.symptoms.map(s => `${s.label}: average ${average(s.average ?? 0)} of ${s.max}`).join('; ') + '.');
 line('Airway clearance', 13); line(r.clearance);
 line('Antibiotics', 13); line(r.antibiotics);
 line('Treatments', 13); if (!r.treatments.length) line('None recorded');
 for (const t of r.treatments) { line(t.name, 11); line(`Schedule: ${t.schedule}`); if (t.cycle) line(t.cycle); line(`Logs, last 90 days: ${t.doses.join('; ') || 'None recorded'}`); line(`Side effect notes, last 90 days: ${t.notes.join('; ') || 'None recorded'}`); }
 line(DISCLAIMER, 8); await exportFile(pdf.output('blob'), 'BroncDaily-doctor-report.pdf', 'application/pdf');
}
