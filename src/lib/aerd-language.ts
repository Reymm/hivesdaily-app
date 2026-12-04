import dictionary from './locales/fr-ca-map.json';

export type ReadingLanguage = 'en-CA' | 'fr-CA';
const french: Readonly<Record<string, string>> = dictionary;

type Pattern = { re: RegExp; slots: string[]; target: string };
const SLOT = /\{v\d+\}/g;
const escape = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
/** Keys with {v1} slots, longest fixed text first, so the most specific pattern wins. */
const patterns: Pattern[] = Object.entries(french).filter(([k]) => /\{v\d+\}/.test(k) && k.replace(SLOT, '').trim().length > 0)
  .sort((a, b) => b[0].replace(SLOT, '').length - a[0].replace(SLOT, '').length)
  .map(([k, target]) => ({ re: new RegExp(`^${k.split(SLOT).map(escape).join('(.*?)')}$`, 's'), slots: k.match(SLOT) ?? [], target }));

/** A value inside a pattern stays as written unless it is itself app text (a label, a list of labels); names, numbers and notes pass through. */
function slotValue(value: string, depth: number): string {
  const exact = french[value];
  if (exact !== undefined) return exact;
  const cap = value.charAt(0).toUpperCase() + value.slice(1);
  if (cap !== value && french[cap] !== undefined) { const t = french[cap]; return t.charAt(0).toLowerCase() + t.slice(1); }
  if (value.includes(', ')) return value.split(', ').map(v => slotValue(v, depth)).join(', ');
  return depth < 2 ? match(value, depth + 1) ?? value : value;
}
function match(source: string, depth: number): string | undefined {
  for (const p of patterns) {
    const m = p.re.exec(source);
    if (!m) continue;
    const values = m.slice(1);
    return p.target.replace(SLOT, token => { const i = p.slots.indexOf(token); return i < 0 ? token : slotValue(values[i] ?? '', depth); });
  }
  return undefined;
}

let appLanguage: ReadingLanguage = 'en-CA';
/** The reading language the app is showing now, set by the reading language provider, for text that lib code shows (toasts). */
export function setAppLanguage(language: ReadingLanguage) { appLanguage = language; }
/** Translate text shown from lib code, such as a toast, into the reading language the app is showing. */
export function appText(source: string): string { return translate(source, appLanguage); }

/** Exact source lookup, then {v1} pattern keys for text built with data inside. English is never rewritten. */
export function translate(source: string, language: ReadingLanguage): string {
  if (language !== 'fr-CA') return source;
  return french[source] ?? match(source, 0) ?? source;
}

/** Match an interpolated dictionary key without translating the inserted user data. */
export function translateTemplate(parts: readonly string[], values: readonly unknown[], language: ReadingLanguage): string {
  const source = parts.reduce((out, part, i) => out + part + (i < values.length ? String(values[i] ?? '') : ''), '');
  if (language !== 'fr-CA') return source;
  const exact = french[source];
  if (exact !== undefined) return exact;
  for (const [key, value] of Object.entries(french)) {
    const tokens: string[] = key.match(/\{[^{}]+\}/g) ?? [];
    if (tokens.length !== values.length || JSON.stringify(key.split(/\{[^{}]+\}/g)) !== JSON.stringify(parts)) continue;
    return value.replace(/\{[^{}]+\}/g, token => String(values[tokens.indexOf(token)] ?? token));
  }
  return source;
}

export function formatNumber(value: number, language: ReadingLanguage, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language, options).format(value);
}

export function formatDate(value: Date, language: ReadingLanguage, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(language, options).format(value);
}