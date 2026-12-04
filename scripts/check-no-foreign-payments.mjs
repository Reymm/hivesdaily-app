#!/usr/bin/env node
// Fleet payment gate (the same file in all six apps). Each app's build must carry
//   1. none of the other five apps' Stripe links or RevenueCat keys, and
//   2. every one of its own Stripe links and RevenueCat keys (a missing or mistyped value fails the build).
// The app is named in scripts/payment-app.txt; every app's values are in scripts/fleet-payment-values.json.
// These are public values (payment links and RevenueCat public SDK keys) that ship in the web bundle; no secrets here.
// Usage: node scripts/check-no-foreign-payments.mjs <dir> [<dir> ...]   (exit 1 on any problem)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const byApp = JSON.parse(readFileSync(join(here, 'fleet-payment-values.json'), 'utf8'));
export const THIS_APP = readFileSync(join(here, 'payment-app.txt'), 'utf8').trim();
if (!byApp[THIS_APP]) throw new Error(`payment-app.txt names "${THIS_APP}", which is not in fleet-payment-values.json`);
const own = byApp[THIS_APP];
const foreign = Object.entries(byApp).filter(([app]) => app !== THIS_APP).flatMap(([app, vs]) => vs.map((v) => [app, v]));
const TEXT = /\.(js|mjs|cjs|ts|tsx|html|json|css|txt|map)$/;

function* files(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'fleet-payment-values.json') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (TEXT.test(name)) yield p;
  }
}

/** Every place another app's payment value appears, as "file: app value". */
export function findForeignPayments(dirs) {
  const hits = [];
  for (const dir of dirs) for (const f of files(dir)) {
    const s = readFileSync(f, 'utf8');
    for (const [app, v] of foreign) if (s.includes(v)) hits.push(`${f}: ${app} ${v}`);
  }
  return hits;
}

/** This app's own payment values that appear nowhere in the given folders. */
export function findMissingOwnPayments(dirs) {
  const seen = new Set();
  for (const dir of dirs) for (const f of files(dir)) {
    const s = readFileSync(f, 'utf8');
    for (const v of own) if (s.includes(v)) seen.add(v);
  }
  return own.filter((v) => !seen.has(v));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dirs = process.argv.slice(2);
  if (!dirs.length) { console.error('usage: check-no-foreign-payments.mjs <dir> ...'); process.exit(2); }
  const hits = findForeignPayments(dirs);
  const missing = findMissingOwnPayments(dirs);
  if (hits.length) { console.log(`check-no-foreign-payments: FAILED, another app's payment values in ${THIS_APP}:`); hits.forEach((h) => console.log('  ' + h)); }
  if (missing.length) { console.log(`check-no-foreign-payments: FAILED, ${THIS_APP}'s own payment values are missing:`); missing.forEach((m) => console.log('  ' + m)); }
  if (hits.length || missing.length) process.exit(1);
  console.log(`check-no-foreign-payments: OK. ${THIS_APP}: all ${own.length} own payment values present; none of ${foreign.length} other-app values in ${dirs.join(', ')}.`);
}
