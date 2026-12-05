// The app icon must be HivesDaily's own approved mark (three welts on a line of skin), never the AERDaily three circles and never a picture
// with another app's name in it. The approved file's SHA-256 is pinned in assets/icon.sha256; CI copies
// assets/icon.png into the iOS and Android icon sets only after this passes. To change the icon on purpose,
// render it from fleet-sites/app-icons in Reymm/aerdaily-app, replace assets/icon.png and update the pin
// in the same commit. See docs/APP-ICON.md.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const pinned = readFileSync('assets/icon.sha256', 'utf8').trim().split(/\s+/)[0];
const actual = sha('assets/icon.png');
const problems = [];
if (actual !== pinned) problems.push(`assets/icon.png is ${actual}, the approved HivesDaily icon is ${pinned}`);
const buf = readFileSync('assets/icon.png');
const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
if (w !== 1024 || h !== 1024) problems.push(`assets/icon.png is ${w}x${h}, expected 1024x1024`);
// Loose copies at the repo root must not drift back to an old icon either.
for (const extra of ['hivesdaily-icon-final.png']) if (existsSync(extra) && sha(extra) !== pinned) problems.push(`${extra} differs from assets/icon.png`);
if (problems.length) { console.error('check-app-icon: FAILED'); for (const p of problems) console.error('  - ' + p); process.exit(1); }
console.log(`check-app-icon: OK. HivesDaily icon ${actual} (${w}x${h})`);
