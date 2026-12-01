import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import dictionary from '@/lib/locales/fr-ca-map.json';
import { formatDate, formatNumber, translate, translateTemplate } from '@/lib/aerd-language';
import { blankProfile, parseBackup, type Store } from '@/lib/aerd-store';
import { planReminders, reminderText } from '@/lib/aerd-reminders';
import { CHECK_FIELDS, CONTROL_QUESTIONS, DAILY_LINES_SOURCE, DISCLAIMER, EAT_CARDS, HEADLINE, MYTHS, PRESETS, PRESET_NOTE, SOURCE_TITLES, SWELLING_SITES, TRIGGERS, UAS7_BANDS, UAS7_EXPLAINER, URGENT_LINE } from './fr-sources';
import { COUNTRIES, COUNTRY_FACTS } from '@/lib/aerd-countries';
import { TREATMENT_INFO } from '@/lib/aerd-treatments';
import { researchEducation, researchResources } from '@/lib/aerd-research';
import { NEWS } from '@/lib/aerd-news';
import { RESEARCH_WORDING_VERSION } from '@/lib/aerd-consent-schema';

const fr = (s: string) => translate(s, 'fr-CA');
const FR = dictionary as Record<string, string>;
const DRUGS = ['Xolair', 'omalizumab', 'Dupixent', 'dupilumab', 'Rhapsido', 'remibrutinib', 'cetirizine', 'levocetirizine', 'loratadine', 'desloratadine', 'fexofenadine', 'bilastine', 'rupatadine', 'famotidine', 'montelukast', 'ciclosporin', 'cyclosporine', 'prednisone', 'prednisolone', 'ibuprofen', 'naproxen'];

describe('Canadian French reading language', () => {
  it('ships a full fr-CA dictionary and leaves English and unknown text unchanged', () => {
    expect(Object.keys(FR).length).toBeGreaterThan(850);
    expect(fr('Home')).toBe('Accueil');
    expect(fr('Settings')).toBe('Réglages');
    expect(translate('Home', 'en-CA')).toBe('Home');
    expect(fr('Unlisted source 123')).toBe('Unlisted source 123');
  });
  it('translates every piece of app content: check in, triggers, presets notes, myths, Eat and drink, treatments, Learn, news, daily lines, countries', () => {
    const all: string[] = [HEADLINE, DISCLAIMER, URGENT_LINE, UAS7_EXPLAINER, PRESET_NOTE, ...TRIGGERS, ...SWELLING_SITES, ...UAS7_BANDS.map(b => b.label), ...CONTROL_QUESTIONS.flatMap(q => [q.q, ...q.options]), ...CHECK_FIELDS.flatMap(f => [f.label, ...f.options, ...(f.help ? [f.help] : [])]), ...PRESETS.map(p => p.note),
      ...MYTHS.flatMap(m => [m[0], m[1], m[2], m[3]]), ...EAT_CARDS.flatMap(c => [c.title, ...c.body, ...(c.source ? [c.source.label] : [])]), ...Object.values(SOURCE_TITLES),
      ...Object.values(TREATMENT_INFO).flatMap(i => [i.brand, i.summary, ...(i.giving ? [i.giving] : []), ...(i.missed ? [i.missed] : []), ...i.warnings, ...(i.notes ?? []), i.source.label]),
      ...researchEducation.flatMap(r => [r.title_plain, r.summary_patient_friendly, r.evidence_type, r.limitations, r.source_name]), ...researchResources.flatMap(r => [r.what_it_is]),
      ...NEWS.flatMap(n => [n.title, n.summary, n.tag]), ...DAILY_LINES_SOURCE, ...COUNTRIES.map(c => c.name),
      ...Object.values(COUNTRY_FACTS).flatMap(f => [f.xolair, f.dupixent, f.rhapsido, f.doctor, f.care, ...(f.names ? [f.names] : []), ...(f.consent && f.consent.length > 4 ? [f.consent] : [])])];
    const same = new Set(['British Association of Dermatologists', 'Xolair (omalizumab)', 'Dupixent (dupilumab)', 'Rhapsido (remibrutinib)', 'Cetirizine', 'Levocetirizine', 'Loratadine', 'Desloratadine', 'Fexofenadine', 'Bilastine', 'Rupatadine', 'Montelukast', 'Canada', 'Stress', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    const missing = all.filter(s => fr(s) === s && !same.has(s));
    expect(missing).toEqual([]);
  });
  it('translates every literal string the screens pass to readText', () => {
    const dir = join(process.cwd(), 'src/components/aerd');
    const keep = new Set(['HivesDaily', 'Matt', 'App Store', 'Google Play', 'English', '$', '/100', '/10', '“', '”', '· ', '(', ')', '.', '↗', ':', 'Langue de lecture', 'Canadian French — Français canadien', 'Suggestion', 'Date', 'Notifications', '2d', 'Xolair (omalizumab)', 'Dupixent (dupilumab)', 'Rhapsido (remibrutinib)', 'Urticaria Day']);
    const missing: string[] = [];
    for (const f of readdirSync(dir)) {
      const src = readFileSync(join(dir, f), 'utf8');
      for (const m of src.matchAll(/(?:readText|text)\((["'])((?:(?!\1)[^\\]|\\.)*)\1\)/g)) {
        const s = m[2]!.replace(/\\(["'])/g, '$1');
        if (!/[A-Za-z]/.test(s) || keep.has(s.trim()) || /^[\w.-]+@[\w.-]+$/.test(s)) continue;
        if (fr(s) === s) missing.push(`${f}: ${s}`);
      }
    }
    expect(missing).toEqual([]);
  });
  it('keeps every slot in each pattern key, and fills slots with the original data', () => {
    for (const [en, f] of Object.entries(FR)) expect([...f.matchAll(/\{v\d+\}/g)].map(x => x[0]).sort(), en).toEqual([...en.matchAll(/\{v\d+\}/g)].map(x => x[0]).sort());
    expect(fr('Course day 4')).toBe('Jour 4 du traitement');
    expect(fr('Send your suggestion or correction to help@hivesdaily.com.')).toBe('Envoie ta suggestion ou ta correction à help@hivesdaily.com.');
    expect(fr('Your weekly hive score (UAS7)')).toBe('Ton score d’urticaire de la semaine (UAS7)');
    expect(fr('daily, 2 times a day')).toBe('chaque jour, 2 fois par jour');
    expect(fr('every 4 weeks')).toBe('toutes les 4 semaines');
    expect(fr('on Monday, Wednesday, Friday, 28 days on, 28 days off')).toBe('chaque lundi, mercredi, vendredi, 28 jours avec, 28 jours sans');
  });
  it('keeps emergency, crisis and poison numbers and service names exact in every country', () => {
    for (const f of Object.values(COUNTRY_FACTS)) for (const en of [f.emergency, f.crisis, ...(f.poison ? [f.poison] : [])]) {
      const t = fr(en);
      // Phone and service numbers stay exact and in order; opening hours may use the 24 hour clock (8am to 10pm is de 8 h à 22 h).
      expect(t.replace(/\d+ h\b/g, '').match(/\d+/g), en).toEqual(en.replace(/\d+\s*[ap]m\b/g, '').match(/\d+/g));
      for (const name of en.match(/\b(Samaritans|Shout|Pieta|Lifeline|Healthdirect|Healthline|Need to Talk|NHS 111|Poison Help|988 Suicide(?: and)? Crisis (?:Lifeline|Helpline)|National Poisons (?:Information )?Centre|Poisons Information)\b/g) ?? []) expect(t, en).toContain(name);
    }
    for (const f of Object.values(COUNTRY_FACTS)) for (const d of ['Xolair', 'Dupixent', 'Rhapsido']) for (const en of [f.xolair, f.dupixent, f.rhapsido]) if (en.includes(d)) expect(fr(en)).toContain(d);
    for (const f of Object.values(COUNTRY_FACTS)) for (const en of [f.dupixent, f.rhapsido]) expect(fr(en).match(/\d+/g), en).toEqual(en.match(/\d+/g));
  });
  it('keeps drug names exact wherever they appear', () => {
    for (const [en, f] of Object.entries(FR)) for (const d of DRUGS) if (en.toLowerCase().includes(d.toLowerCase())) expect(f.toLowerCase(), `${d} in ${en}`).toContain(d.toLowerCase());
  });
  it('never translates or changes the research wording version', () => {
    expect(RESEARCH_WORDING_VERSION).toBe('research-v2-hives-2026-12-01');
    expect(fr(`Research wording version: ${RESEARCH_WORDING_VERSION}.`)).toBe('Version du texte sur la recherche : research-v2-hives-2026-12-01.');
    expect(Object.values(FR).join(' ')).not.toMatch(/research-v[0-9]-(?!hives-2026-11-29)/);
  });
  it('defaults older profiles to English without requiring new fields', () => {
    const p = blankProfile();
    const s = parseBackup(JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
    expect(s.profiles[0]?.readingLanguage ?? 'en-CA').toBe('en-CA');
  });
  it('remembers French with the profile without touching any other saved data', () => {
    const p = blankProfile();
    p.checks.push({ id: 'first', date: '2026-11-28', values: [1,2,1,3,4,3,2,1], swelling: ['Lips'], taken: [], pills: {}, triggers: ['Heat'], note: 'My own words stay unchanged.' });
    p.treatments.push({ id: 'drug', name: 'Xolair (omalizumab)', kind: 'Injection', days: 28, next: '2026-11-28', started: '2026-11-28', dose: 'As prescribed', reminder: true, time: '09:00', notes: [], history: [] });
    const original: Store = { version: 1, active: p.id, profiles: [p] };
    const french = parseBackup(JSON.stringify({ ...original, profiles: [{ ...p, readingLanguage: 'fr-CA' }] }));
    expect(french.profiles[0]?.readingLanguage).toBe('fr-CA');
    const { readingLanguage, ...unchanged } = french.profiles[0] ?? {};
    expect(unchanged).toEqual(p);
  });
  it('uses reading language dates and decimal separators without changing numeric values', () => {
    expect(formatNumber(1234.5, 'fr-CA')).toBe('1 234,5');
    expect(formatNumber(1234.5, 'en-CA')).toBe('1,234.5');
    expect(formatDate(new Date(2026, 10, 28), 'fr-CA', { month: 'long' })).toBe('novembre');
  });
  it('keeps medication names and notification schedules intact while translating reminder text', () => {
    expect(translateTemplate(['Time for your ', ''], ['Xolair'], 'fr-CA')).toBe('C’est le moment : Xolair');
    const p = blankProfile();
    p.treatments.push({ id: 'drug', name: 'Fexofenadine', kind: 'Pill', days: 1, weekdays: [1,3,5], next: '2026-11-28', started: '2026-11-28', dose: '', reminder: true, time: '09:00', notes: [], history: [] });
    const now = new Date('2026-11-28T00:00:00');
    const en = planReminders(p.treatments, now, 'en-CA');
    const frPlan = planReminders(p.treatments, now, 'fr-CA');
    expect(frPlan.map(({ title, ...timing }) => timing)).toEqual(en.map(({ title, ...timing }) => timing));
    expect(frPlan[0]?.title).toBe('C’est le moment : Fexofenadine');
    expect(reminderText({ name: 'Rhapsido (remibrutinib)', days: 1 }, 'fr-CA')).toBe('C’est le moment : Rhapsido');
  });
});
