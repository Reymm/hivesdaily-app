// Fleet checklist: the loading screen shows this app's own mark (Muse, icon defects: never the AERDaily triad),
// and the palette's --primary, --sky and --coral stay this app's own.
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
  it('the loader shows this app\'s own mark, never the AERDaily three circles', () => {
    const loader = shell.match(/<main className="triad-loader"[^>]*>.*?<\/main>/)?.[0] ?? '';
    expect(loader).toContain('<AppTile className="app-mark-pulse"');
    expect(loader).not.toMatch(/tb[123]"|<circle/);
    expect(css).toContain('.app-mark-pulse');
  });
  it("no ball colour is another app's", () => {
    const others = Object.entries(FLEET).filter(([k]) => k !== SELF).flatMap(([, xs]) => xs);
    for (const n of ['primary', 'sky', 'coral']) { const x = v(n); expect(x, n).toBeTruthy(); expect(others, `--${n} ${x}`).not.toContain(x); }
  });
});
