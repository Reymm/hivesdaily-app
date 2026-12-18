// Matt, 18 Dec 2026: the locked family listen line on About, with only the app name changed per app.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const read = (p: string) => readFileSync(resolve(__dirname, '..', '..', p), 'utf8');
const EN = "HivesDaily is still being built, with constant updates and changes. What the community suggests helps decide what comes next. I'm listening — tell me what would help.";
const FR = 'HivesDaily est encore en construction, avec des mises à jour et des changements constants. Ce que la communauté suggère aide à décider de la suite. Je t’écoute — dis-moi ce qui t’aiderait.';
describe('About: the locked listen line', () => {
  const source = read('src/components/aerd/pages.tsx');
  const fr = JSON.parse(read('src/lib/locales/fr-ca-map.json')) as Record<string, string>;
  it('is on the About page word for word, once', () => {
    expect(source.split(EN).length - 1).toBe(1);
  });
  it('has its French translation', () => {
    const key = Object.keys(fr).find(k => k.includes(EN));
    expect(key).toBeTruthy();
    expect(fr[key!]).toContain(FR);
  });
  it('leaves no conflicting line in English or French', () => {
    const all = source + JSON.stringify(fr);
    for (const gone of [/build everything/i, /can't build/i, /do my best to build it well/, /every update comes from what you tell me/, /tout construire/, /je ferai de mon mieux pour bien le construire/, /chaque mise à jour vient de ce que tu me dis/])
      expect(all).not.toMatch(gone);
  });
});
