/**
 * Fleet backup code (owner decision, Dec 4). Shared word for word by AERDaily, N-ERD Daily,
 * EREA Daily, HivesDaily, BroncDaily and Nasal Polyps Daily: copy this folder, do not fork it.
 *
 * A backup code is 7 plain words from a 128 word list (49 bits). The lists are aligned by
 * position in English, French, German and Spanish, so a code shown in one language can be typed
 * back in any of them; accents and capitals do not matter. Each word is one position, so a
 * code is really 7 numbers, and the server only ever receives a scrambled (hashed) copy of
 * its canonical form.
 */
export const CODE_WORDS = 7;
export type CodeLanguage = 'en' | 'fr' | 'de' | 'es';

// Position i in every list is the same word.
const LISTS: Record<CodeLanguage, string> = {
  en: 'apple river cloud tiger lemon garden horse moon bread candle forest rabbit piano bridge orange island window frog basket mountain pepper violin cherry dolphin kettle meadow lantern pillow honey eagle carrot ladder ocean button tomato feather butter desert parrot hammer cookie valley zebra compass grape harbor spoon owl potato star whale blanket peach castle pencil lion mushroom snow drum pear sheep umbrella wheat clock fox lake boat onion bear mirror rain melon penguin key wind flute squirrel salt tree shell table sugar duck path bell olive cat field thunder rice camel door summer bee cheese rocket wolf sand guitar plum deer glove cocoa hill swan soup train garlic nest coffee snail winter bottle lamp goat stone corn wave rose mouse shoe jam sky fish chair almond planet tulip',
  fr: 'pomme rivière nuage tigre citron jardin cheval lune pain bougie forêt lapin piano pont orange île fenêtre grenouille panier montagne poivre violon cerise dauphin bouilloire prairie lanterne oreiller miel aigle carotte échelle océan bouton tomate plume beurre désert perroquet marteau biscuit vallée zèbre boussole raisin port cuillère hibou patate étoile baleine couverture pêche château crayon lion champignon neige tambour poire mouton parapluie blé horloge renard lac bateau oignon ours miroir pluie melon manchot clé vent flûte écureuil sel arbre coquillage table sucre canard sentier cloche olive chat champ tonnerre riz chameau porte été abeille fromage fusée loup sable guitare prune cerf gant cacao colline cygne soupe train ail nid café escargot hiver bouteille lampe chèvre pierre maïs vague rose souris chaussure confiture ciel poisson chaise amande planète tulipe',
  de: 'apfel fluss wolke tiger zitrone garten pferd mond brot kerze wald hase klavier brücke orange insel fenster frosch korb berg pfeffer geige kirsche delfin kessel wiese laterne kissen honig adler karotte leiter ozean knopf tomate feder butter wüste papagei hammer keks tal zebra kompass traube hafen löffel eule kartoffel stern wal decke pfirsich burg bleistift löwe pilz schnee trommel birne schaf schirm weizen uhr fuchs see boot zwiebel bär spiegel regen melone pinguin schlüssel wind flöte eichhorn salz baum muschel tisch zucker ente pfad glocke olive katze feld donner reis kamel tür sommer biene käse rakete wolf sand gitarre pflaume hirsch handschuh kakao hügel schwan suppe zug knoblauch nest kaffee schnecke winter flasche lampe ziege stein mais welle rose maus schuh marmelade himmel fisch stuhl mandel planet tulpe',
  es: 'manzana río nube tigre limón jardín caballo luna pan vela bosque conejo piano puente naranja isla ventana rana cesta montaña pimienta violín cereza delfín tetera prado farol almohada miel águila zanahoria escalera océano botón tomate pluma mantequilla desierto loro martillo galleta valle cebra brújula uva puerto cuchara búho patata estrella ballena manta melocotón castillo lápiz león seta nieve tambor pera oveja paraguas trigo reloj zorro lago barco cebolla oso espejo lluvia melón pingüino llave viento flauta ardilla sal árbol concha mesa azúcar pato sendero campana aceituna gato campo trueno arroz camello puerta verano abeja queso cohete lobo arena guitarra ciruela ciervo guante cacao colina cisne sopa tren ajo nido café caracol invierno botella lámpara cabra piedra maíz ola rosa ratón zapato mermelada cielo pez silla almendra planeta tulipán',
};
export const WORDS: Record<CodeLanguage, readonly string[]> = Object.fromEntries(
  Object.entries(LISTS).map(([k, v]) => [k, Object.freeze(v.split(' '))]),
) as Record<CodeLanguage, readonly string[]>;

/** Lower case, no accents, German umlauts also typed as ae/oe/ue, ß as ss. */
export function fold(word: string): string {
  return word.trim().toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '');
}
const umlautAlt = (w: string) => w.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
const INDEX: Map<string, Set<number>> = (() => {
  const m = new Map<string, Set<number>>();
  for (const list of Object.values(WORDS)) list.forEach((w, i) => {
    for (const k of new Set([fold(w)])) { if (!m.has(k)) m.set(k, new Set()); m.get(k)!.add(i); }
  });
  return m;
})();

/** A fresh random code as 7 positions. Uses the platform's secure random source. */
export function newCode(random: (n: number) => Uint8Array = n => crypto.getRandomValues(new Uint8Array(n))): number[] {
  return [...random(CODE_WORDS)].map(b => b & 127); // 256 is a multiple of 128, so every word is equally likely
}
/** The code as words in the screen's language, e.g. "apple river cloud tiger lemon garden horse". */
export function codeWords(code: readonly number[], lang: CodeLanguage): string[] { return code.map(i => WORDS[lang][i]!); }
export function formatCode(code: readonly number[], lang: CodeLanguage): string { return codeWords(code, lang).join(' '); }

/** Reads a typed code in any of the four languages. Returns null unless it is exactly 7 known words. */
export function parseCode(typed: string): number[] | null {
  const parts = typed.split(/[\s,.;:/·\-–—]+/).map(fold).filter(Boolean);
  if (parts.length !== CODE_WORDS) return null;
  const out: number[] = [];
  for (const p of parts) {
    const hit = INDEX.get(p) ?? INDEX.get(umlautAlt(p));
    if (!hit || hit.size !== 1) return null;
    out.push([...hit][0]!);
  }
  return out;
}
/** The one form that is ever hashed or sent: positions, so every language gives the same result. */
export function canonicalCode(code: readonly number[]): string { return code.map(i => String(i).padStart(3, '0')).join('-'); }

/** Local copy so Settings can show the code again. The server never stores it in this form. */
export const codeKeys = (app: string) => ({ code: `${app}-backup-code`, savedAt: `${app}-backup-code-saved-at` });
export function storedCode(s: Storage, app: string): number[] | null {
  try { const v = JSON.parse(s.getItem(codeKeys(app).code) ?? 'null'); return Array.isArray(v) && v.length === CODE_WORDS && v.every(n => Number.isInteger(n) && n >= 0 && n < 128) ? v : null; } catch { return null; }
}
export function storeCode(s: Storage, app: string, code: readonly number[]) { s.setItem(codeKeys(app).code, JSON.stringify(code)); }
export function markCodeSaved(s: Storage, app: string, at = new Date()) { s.setItem(codeKeys(app).savedAt, at.toISOString()); }
/** For someone who never saw the setup ask (they set up before Dec 12): the sign in ask comes after the first check in. */
export const ASK_AFTER_DAYS = 1;
/** After "Not now" the full ask waits this many days; the small card stays on Home meanwhile. */
export const REASK_AFTER_DAYS = 30;
const askKey = (app: string) => `${app}-safety-ask-shown`;
const notNowKey = (app: string) => `${app}-safety-not-now`;
export function markAskShown(s: Storage, app: string, at = new Date()) { if (!s.getItem(askKey(app))) s.setItem(askKey(app), at.toISOString()); }
export function askShown(s: Storage, app: string) { return Boolean(s.getItem(askKey(app))); }
export function markNotNow(s: Storage, app: string, at = new Date()) { s.setItem(notNowKey(app), at.toISOString()); }
/** Done means a sign in is linked. A saved backup code is a quiet extra in Settings, not a reason to stop asking. */
export function safetyDone(_s: Storage, _app: string, linkedSignIn: boolean) { return linkedSignIn; }
/**
 * Home, in order: nothing (signed in, or no check in yet and no answer to the setup ask), the full ask, or the small
 * card that stays until a sign in is linked. "Not now" (at setup, on Home or in Settings) shows the small card, and the
 * full ask comes back calmly a week later. Someone who never saw the setup ask (an update) gets it after a check in.
 */
export function homeSafety(s: Storage, app: string, linkedSignIn: boolean, loggedDays: number, now = new Date()): 'none' | 'ask' | 'reminder' {
  if (safetyDone(s, app, linkedSignIn)) return 'none';
  const notNow = Date.parse(s.getItem(notNowKey(app)) ?? '');
  if (Number.isFinite(notNow)) return now.getTime() - notNow >= REASK_AFTER_DAYS * 86_400_000 ? 'ask' : 'reminder';
  return loggedDays < ASK_AFTER_DAYS ? 'none' : 'ask';
}
/** A backup code the person asked for and saved (Settings). A code made quietly for a sign in does not count. */
export function codeSaved(s: Storage, app: string): boolean { return storedCode(s, app) !== null && Boolean(s.getItem(codeKeys(app).savedAt)); }
/**
 * Where this device's logs live (owner decision, Dec 12: simplify). A new device sends nothing until the person signs in,
 * saves a backup code, or turns on research sharing (which says what is shared), so "saved on this device only" is true.
 * A device that already backed up to its automatic account (set up before Dec 12) keeps doing so quietly, so its logs
 * stay safe for the sign in that joins them; it is told it is not signed in yet, never that it is backed up.
 */
export type StorageState = 'account' | 'code' | 'unsigned' | 'device';
export type StorageFacts = { linked: boolean; codeSaved: boolean; researchShare: boolean; silentBackup?: boolean };
export function storageState(o: StorageFacts): StorageState {
  // Saying yes to research is never a reason to upload: research has no store yet, and logs never leave under a name for it.
  return o.linked ? 'account' : o.codeSaved ? 'code' : o.silentBackup ? 'unsigned' : 'device';
}
/** Whether automatic backup may send this device's logs to the server. */
export function uploadAllowed(o: StorageFacts): boolean { return storageState(o) !== 'device'; }
/** Kept for callers of the first design: the reminder only after the ask has been shown. */
export function showBackupReminder(s: Storage, app: string, linkedSignIn: boolean): boolean {
  return askShown(s, app) && !safetyDone(s, app, linkedSignIn);
}
