#!/usr/bin/env node
/**
 * check-no-full-name.mjs: fail the build if the owner's full name is anywhere in the shipped output.
 * Fleet rule (locked): first name Matt only, in every app, site, policy, page metadata and store text.
 * Reads every file in the output (scripts, pages, styles, JSON, manifests, anything text-like), including
 * escaped forms (&nbsp;,  , %20, a no-break space).
 *
 * Usage: node scripts/check-no-full-name.mjs <outputDir> [moreDirs...]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const first = 'Matt', last = 'R' + 'ey';
const gap = String.raw`(?:\s|&nbsp;|&#160;|\\u00a0|\\x20|%20| |[-_.])+`;
const FULL = new RegExp(`\\b${first}${gap}${last}\\b`, 'i');
const dirs = process.argv.slice(2);
if (!dirs.length) { console.error('check-no-full-name: pass the build output folder.'); process.exit(1); }
const hits = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) { walk(p); continue; }
    if (st.size > 50 * 1024 * 1024) continue;
    const text = readFileSync(p).toString('latin1');
    const m = text.match(FULL);
    if (m) hits.push(`${p}: …${text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 20).replace(/\s+/g, ' ')}…`);
  }
}
for (const d of dirs) { if (!existsSync(d)) { console.error(`check-no-full-name: ${d} does not exist.`); process.exit(1); } walk(d); }
if (hits.length) {
  console.error(`check-no-full-name: FAILED. The owner's full name is in the shipped output (first name only):`);
  for (const h of hits) console.error(`  - ${h}`);
  process.exit(1);
}
console.log(`check-no-full-name: OK. No full name in ${dirs.join(', ')}.`);
