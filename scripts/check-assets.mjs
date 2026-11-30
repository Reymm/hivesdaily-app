#!/usr/bin/env node
/**
 * check-assets.mjs — fail the build if any image the code references is
 * missing from the built web output.
 *
 * Why this exists (Nov 29, 2026): build 112 shipped with three photos
 * missing from the phone package (the omega diet salmon, the About family
 * photo, the share card). The code pointed at Lovable-hosted asset stub
 * addresses (/@/assets/*.asset.json -> /__l5e/assets-v1/...) that only
 * resolve on Lovable's servers. On the website they looked fine; inside
 * the phone app the addresses were empty and iOS drew a broken-image box.
 * The 91 dish photos, carried as plain public-folder files, all worked.
 *
 * What it checks, against the build output directory:
 *   1. No source file imports a '.asset.json' stub ever again.
 *   2. Every '/...' image path written in the source exists in the output.
 *   3. The packaged HivesDaily images are present by name (the lockup the
 *      in-app logo uses, and the share card).
 *   4. Any '/__l5e/assets-v1/...' address still referenced by the built
 *      files has a real file sitting at that address in the output.
 *
 * Usage: node scripts/check-assets.mjs [outputDir]   (default: dist)
 * Exit code 1 with a plain list when anything is missing.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const outDir = process.argv[2] || 'dist';
const srcDir = 'src';
const failures = [];

function walk(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, exts, out);
    else if (exts.includes(extname(p))) out.push(p);
  }
  return out;
}

if (!existsSync(outDir)) {
  console.error(`check-assets: build output directory "${outDir}" does not exist. Pass the real output dir as the first argument.`);
  process.exit(1);
}

const srcFiles = walk(srcDir, ['.ts', '.tsx']);

// 1. No Lovable asset-stub imports anywhere in the source.
for (const f of srcFiles) {
  const text = readFileSync(f, 'utf8');
  if (text.includes('.asset.json')) {
    failures.push(`${f}: imports a Lovable asset stub (.asset.json). Carry the real file in public/ and reference its path instead.`);
  }
}

// 2. Every '/...' image path in the source must exist in the output.
const imgPath = /(?<![\/:])\/[\w./-]+\.(?:jpe?g|png|webp|gif|svg)/g;
const referenced = new Set();
for (const f of srcFiles) {
  const text = readFileSync(f, 'utf8');
  for (const m of text.matchAll(imgPath)) referenced.add(m[0]);
}
for (const p of referenced) {
  if (!existsSync(join(outDir, p))) failures.push(`referenced in source but missing from build output: ${p}`);
}

// 3. The HivesDaily packaged images, by name, whatever the source says.
for (const p of ['/hivesdaily-logo-full.png', '/hivesdaily-share-card-1200x630.png', '/icon-192.png', '/icon-512.png']) {
  if (!existsSync(join(outDir, p))) failures.push(`required photo missing from build output: ${p}`);
}

// 4. Any stub address the built files still point at must resolve to a file.
const stubPath = /\/__l5e\/assets-v1\/[\w./-]+/g;
const builtFiles = walk(outDir, ['.js', '.html', '.css']);
const stubRefs = new Set();
for (const f of builtFiles) {
  const text = readFileSync(f, 'utf8');
  for (const m of text.matchAll(stubPath)) stubRefs.add(m[0]);
}
for (const p of stubRefs) {
  if (!existsSync(join(outDir, p))) failures.push(`built files reference a Lovable-hosted asset that is not in the output: ${p}`);
}

if (failures.length) {
  console.error(`check-assets: FAILED with ${failures.length} problem(s):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`check-assets: OK. ${referenced.size} referenced image path(s) verified in ${outDir}.`);
