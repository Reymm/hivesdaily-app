// Edit only this list to add, change or remove News and stories items.
// Summaries in our own words. No claims beyond the source. Every item needs a working link.
export type NewsTag='Story'|'Research'|'Treatment news';
export type NewsItem={title:string;tag:NewsTag;date?:string;summary:string;sourceName:string;sourceUrl:string};
// date format: 'YYYY-MM' (shown as month and year). Leave it out for no date.
export const NEWS:NewsItem[]=[
{tag:'Treatment news',date:'2025-04',title:'Dupixent approved in the US for chronic hives',summary:'On April 18, 2025, the FDA approved Dupixent (dupilumab), an injection every 2 weeks, for people 12 and older whose chronic spontaneous urticaria stays active despite antihistamines. Approval in other countries differs.',sourceName:'Regeneron news release',sourceUrl:'https://investor.regeneron.com/news-releases/news-release-details/dupixentr-dupilumab-approved-us-first-new-targeted-therapy-over'},
{tag:'Treatment news',date:'2025-09',title:'Rhapsido approved in the US for chronic hives',summary:'On September 30, 2025, the FDA approved Rhapsido (remibrutinib), a tablet taken twice a day, for adults whose chronic spontaneous urticaria stays active despite antihistamines. It works inside mast cells to calm the release of histamine.',sourceName:'Novartis media release',sourceUrl:'https://www.novartis.com/us-en/news/media-releases/novartis-receives-fda-approval-rhapsido-remibrutinib-only-oral-targeted-btki-treatment-chronic-spontaneous-urticaria-csu'},
{tag:'Treatment news',date:'2026-07',title:'Rhapsido approved in Canada',summary:'In July 2026, Health Canada approved Rhapsido (remibrutinib) for adults whose chronic spontaneous urticaria stays active despite antihistamines. Approval is not the same as coverage, so ask your specialist whether it is available to you.',sourceName:'Novartis Canada media release',sourceUrl:'https://www.novartis.com/ca-en/news/media-releases/novartis-receives-health-canada-approval-rrhapsido-remibrutinib-tablets-oral-treatment-adults-csu'},
];
export function sortedNews(list=NEWS){return [...list].sort((a,b)=>(b.date??'').localeCompare(a.date??''));}
export function newsDate(d?:string,locale='en-CA'){if(!d)return null;const [y,m]=d.split('-').map(Number);return new Date(y??2000,(m??1)-1,1).toLocaleDateString(locale,{month:'long',year:'numeric'});}

// ---------- Live news from this app's own Supabase storage bucket ----------
// On opening News: news-<country>.json for the picked country (lowercase code), then news.json, then the list above.
// A country file replaces the shared list for that country (never merged). Other country or none goes straight to news.json.
// Any failure (no bucket, no file, bad JSON, slow network) falls back silently. The page never renders blank.
export const NEWS_BUCKET = 'app-content';
/** One budget for the whole chain (country file, then news.json), not per file. */
export const NEWS_TIMEOUT_MS = 5000;
const TAGS: readonly NewsTag[] = ['Story', 'Research', 'Treatment news'];
function validItem(x: unknown): x is NewsItem {
  if (!x || typeof x !== 'object') return false;
  const n = x as { [K in keyof NewsItem]?: unknown };
  const text = (k: keyof NewsItem) => typeof n[k] === 'string' && (n[k] as string).trim().length > 0;
  return text('title') && text('summary') && text('sourceName') && TAGS.includes(n.tag as NewsTag)
    && typeof n.sourceUrl === 'string' && /^https:\/\//.test(n.sourceUrl)
    && (n.date === undefined || (typeof n.date === 'string' && /^\d{4}-\d{2}$/.test(n.date)));
}
/** A usable list from a news file: an array (or { items: [...] }) with at least one valid item. Invalid items are dropped. */
export function parseNews(data: unknown): NewsItem[] | null {
  const list = Array.isArray(data) ? data : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items) ? (data as { items: unknown[] }).items : null;
  if (!list) return null;
  const items = list.filter(validItem).map(n => ({ tag: n.tag, title: n.title, summary: n.summary, sourceName: n.sourceName, sourceUrl: n.sourceUrl, ...(n.date ? { date: n.date } : {}) }));
  return items.length ? items : null;
}
/** Public URL of a file in the app-content bucket, or null when the backend URL is unknown. */
export function newsFileUrl(file: string, base: string | undefined): string | null {
  return base ? `${base.replace(/\/+$/, '')}/storage/v1/object/public/${NEWS_BUCKET}/${file}` : null;
}
/** The files to try, in order: the picked country first (six countries only), then the shared file. */
export function newsFiles(country: string | undefined): string[] {
  const cc = country && country !== 'other' && /^[A-Za-z]{2}$/.test(country) ? country.toLowerCase() : '';
  return [...(cc ? [`news-${cc}.json`] : []), 'news.json'];
}
async function fetchJson(url: string, fetchImpl: typeof fetch, deadline: number): Promise<unknown> {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw new Error('news-timeout');
  const ctrl = typeof AbortController === 'undefined' ? null : new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => { ctrl?.abort(); reject(new Error('news-timeout')); }, remaining); });
  try {
    const res = await Promise.race([fetchImpl(url, { cache: 'no-cache', ...(ctrl ? { signal: ctrl.signal } : {}) }), timeout]);
    if (!res.ok) throw new Error(`news-${res.status}`);
    return await Promise.race([res.json(), timeout]);
  } finally { clearTimeout(timer); }
}
/** Live news for a country, or the built-in list. One time budget across both files. Never throws, never returns an empty list when built-in news exists. */
export async function loadNews(country: string | undefined, opts: { fetchImpl?: typeof fetch; base?: string | undefined; timeoutMs?: number } = {}): Promise<{ items: NewsItem[]; source: string }> {
  const fetchImpl = opts.fetchImpl ?? (typeof fetch === 'undefined' ? undefined : fetch.bind(globalThis));
  const base = 'base' in opts ? opts.base : import.meta.env?.['VITE_SUPABASE_URL'];
  const deadline = Date.now() + (opts.timeoutMs ?? NEWS_TIMEOUT_MS);
  for (const file of newsFiles(country)) {
    const url = newsFileUrl(file, base);
    if (!url || !fetchImpl || Date.now() >= deadline) break;
    try { const items = parseNews(await fetchJson(url, fetchImpl, deadline)); if (items) return { items: sortedNews(items), source: file }; }
    catch { /* fall through to the next source */ }
  }
  return { items: sortedNews(), source: 'built-in' };
}
