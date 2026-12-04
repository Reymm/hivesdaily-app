// Fleet checklist: the loading screen's three balls are this app's own --primary, --sky and --coral.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync('src/styles.css', 'utf8');
const shell = readFileSync('src/components/aerd/app-shell.tsx', 'utf8');
const v = (name: string) => (css.match(new RegExp(`\\n  --${name}: (oklch\\([^)]*\\));`)) ?? [])[1]?.replace(/\s+/g, ' ');
// Ball colours other apps ship (AERDaily, N-ERD, EREA, Hives, Bronc), as shipped. This app's own are removed below.
const FLEET: Record<string, string[]> = {
  aerdaily: ['oklch(0.52 0.099 182)', 'oklch(0.63 0.086 231)', 'oklch(0.62 0.137 29)'],
  nerdaily: ['oklch(0.46 0.105 255)', 'oklch(0.605 0.092 255)', 'oklch(0.52 0.13 280)'],
  ereadaily: ['oklch(0.510449638 0.119856309 39.276135251)', 'oklch(0.6 0.11 45)', 'oklch(0.54 0.14 18)'],
  hivesdaily: ['oklch(0.55 0.14 58)', 'oklch(0.66 0.15 72)', 'oklch(0.62 0.16 42)'],
  broncdaily: ['oklch(0.481 0.169 335)', 'oklch(0.577 0.151 329)', 'oklch(0.56 0.18 5)'],
};
const SELF = 'hivesdaily';
describe('loading screen colours', () => {
  it('three orbiting balls, one per palette colour', () => {
    const loader = shell.match(/<main className="triad-loader"[^>]*>.*?<\/main>/)?.[0] ?? '';
    for (const c of ['tb1" cx="40" cy="44" r="20" fill="var(--primary)"', 'tb2" cx="60" cy="44" r="20" fill="var(--sky)"', 'tb3" cx="50" cy="61" r="20" fill="var(--coral)"']) expect(loader).toContain(c);
    expect(css).toContain('@keyframes triad-orbit');
  });
  it("no ball colour is another app's", () => {
    const others = Object.entries(FLEET).filter(([k]) => k !== SELF).flatMap(([, xs]) => xs);
    for (const n of ['primary', 'sky', 'coral']) { const x = v(n); expect(x, n).toBeTruthy(); expect(others, `--${n} ${x}`).not.toContain(x); }
  });
});
