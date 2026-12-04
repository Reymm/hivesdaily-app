/** Fleet rule (locked): the owner's first name only, never the full name, in any shipped source or page metadata. */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FULL = new RegExp(`\\bMatt(?:\\s|&nbsp;|\\\\u00a0|[-_.])+${'R' + 'ey'}\\b`, 'i');
function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) { if (n !== 'test') files(p, out); } else out.push(p); }
  return out;
}
describe('no full name in shipped source', () => {
  it('src/ and public/ carry the first name only', () => {
    const bad = [...files('src'), ...files('public')].filter(f => !/\.(png|jpe?g|webp|gif|ico|woff2?)$/.test(f) && FULL.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
