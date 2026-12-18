import { describe, expect, it } from 'vitest';
import { ASK_AFTER_DAYS, CODE_WORDS, WORDS, canonicalCode, fold, formatCode, homeSafety, markAskShown, markCodeSaved, markNotNow, newCode, parseCode, showBackupReminder, storeCode, storedCode } from '@/lib/fleet-backup/backup-code';

describe('fleet backup code', () => {
  it('has four aligned lists of 128 distinct plain words', () => {
    for (const [lang, list] of Object.entries(WORDS)) {
      expect(list, lang).toHaveLength(128);
      expect(new Set(list.map(fold)).size, lang).toBe(128);
      for (const w of list) expect(w, lang).toMatch(/^\p{Ll}+$/u);
    }
  });
  it('no word means two different positions in any two languages', () => {
    const seen = new Map<string, number>();
    for (const list of Object.values(WORDS)) list.forEach((w, i) => {
      const k = fold(w); if (seen.has(k)) expect(seen.get(k), w).toBe(i); seen.set(k, i);
    });
  });
  it('makes a 7 word code with every word equally likely', () => {
    const c = newCode(); expect(c).toHaveLength(CODE_WORDS);
    const counts = new Array(128).fill(0);
    for (let b = 0; b < 256; b++) counts[newCode(() => new Uint8Array(CODE_WORDS).fill(b))[0]!]++;
    expect(new Set(counts)).toEqual(new Set([2]));
  });
  it('reads a code back in any language, with any capitals, accents or separators', () => {
    const c = [1, 15, 46, 99, 0, 127, 73];
    const forms = (['en', 'fr', 'de', 'es'] as const).map(l => formatCode(c, l));
    for (const f of forms) expect(parseCode(f)).toEqual(c);
    expect(parseCode(forms[2]!.toUpperCase().replace(/ü/g, 'ue').replace(/ö/g, 'oe').replace(/ä/g, 'ae'))).toEqual(c);
    expect(parseCode(forms[3]!.normalize('NFD').replace(/[̀-ͯ]/g, '').split(' ').join(' - '))).toEqual(c);
    expect(parseCode(`${forms[0]!.split(' ').slice(0, 3).join(' ')} ${forms[1]!.split(' ').slice(3).join(' ')}`)).toEqual(c);
    expect(canonicalCode(c)).toBe('001-015-046-099-000-127-073');
  });
  it('refuses anything that is not exactly 7 known words', () => {
    expect(parseCode('apple river cloud')).toBeNull();
    expect(parseCode('apple river cloud tiger lemon garden zzz')).toBeNull();
    expect(parseCode('apple river cloud tiger lemon garden horse moon')).toBeNull();
  });
  it('keeps the code on the phone for Settings', () => {
    localStorage.clear();
    expect(storedCode(localStorage, 'nerd')).toBeNull();
    storeCode(localStorage, 'nerd', [1, 2, 3, 4, 5, 6, 7]);
    expect(storedCode(localStorage, 'nerd')).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('Home: nothing before the first check-in, the ask right after it, then the small card until a sign in is linked (apps that still show one)', () => {
    localStorage.clear();
    expect(ASK_AFTER_DAYS).toBe(1);
    expect(homeSafety(localStorage, 'nerd', false, 0)).toBe('none');
    expect(homeSafety(localStorage, 'nerd', false, ASK_AFTER_DAYS)).toBe('ask');
    markAskShown(localStorage, 'nerd');
    expect(homeSafety(localStorage, 'nerd', false, ASK_AFTER_DAYS)).toBe('ask');
    const t0 = new Date('2026-12-12T10:00:00Z');
    markNotNow(localStorage, 'nerd', t0);
    expect(homeSafety(localStorage, 'nerd', false, 2, new Date('2026-12-15T10:00:00Z'))).toBe('reminder');
    // The full ask comes back only after REASK_AFTER_DAYS (30 since 18 Dec 2026, was 7); apps without a Home card never show it again.
    expect(homeSafety(localStorage, 'nerd', false, 2, new Date('2026-12-19T10:00:00Z'))).toBe('reminder');
    expect(homeSafety(localStorage, 'nerd', false, 2, new Date('2027-01-11T10:00:00Z'))).toBe('ask');
    expect(homeSafety(localStorage, 'nerd', true, ASK_AFTER_DAYS)).toBe('none');
    markCodeSaved(localStorage, 'nerd');
    expect(homeSafety(localStorage, 'nerd', false, 30, new Date('2026-12-15T10:00:00Z'))).toBe('reminder');
    expect(showBackupReminder(localStorage, 'nerd', false)).toBe(true);
    localStorage.clear();
    // Not now at setup (owner decision, Dec 12): the small card on Home before any check-in.
    markNotNow(localStorage, 'nerd', t0);
    expect(homeSafety(localStorage, 'nerd', false, 0, new Date('2026-12-13T10:00:00Z'))).toBe('reminder');
  });
  it('a person who linked a sign in early never sees the ask', () => {
    localStorage.clear();
    expect(homeSafety(localStorage, 'nerd', true, 10)).toBe('none');
  });
});

import { BACKUP_STRINGS } from '@/lib/fleet-backup/strings';
describe('fleet backup wording', () => {
  it('every language has every string, with the same slots, and no sell wording', () => {
    const keys = Object.keys(BACKUP_STRINGS.en).sort();
    for (const [lang, set] of Object.entries(BACKUP_STRINGS)) {
      expect(Object.keys(set).sort(), lang).toEqual(keys);
      for (const k of keys) {
        const slots = (s: string) => [...s.matchAll(/\{\w+\}/g)].map(m => m[0]).sort();
        expect(slots((set as Record<string, string>)[k]!), `${lang}.${k}`).toEqual(slots((BACKUP_STRINGS.en as Record<string, string>)[k]!));
        expect((set as Record<string, string>)[k], `${lang}.${k}`).not.toMatch(/sell|sold|vend|verkauf|venta/i);
      }
    }
  });
});
