// Matt, 19 Dec 2026 (settled): the apps are built the same. HivesDaily sends account email through Lovable's email
// service only, like AERDaily and BroncDaily: no outside mail provider, no mail key, no second mailer route. This
// guard keeps the two outside providers and the old hive score out of every tracked file, lock files included.
// The banned names are built from parts so this file is not itself a match in the repo-wide search.
import { describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const P1 = ['re', 'send'].join(''), P2 = ['bre', 'vo'].join(''), P3 = ['send', 'in', 'blue'].join(''), SCORE = ['UA', 'S7'].join(''), SCORE_SPACED = ['UA', 'S[ -]7'].join('');
const BANNED = new RegExp(`${P1}|${P2}|${P3}|${SCORE}|${SCORE_SPACED}|FLEET_EMAIL|EMAIL_FROM`, 'i');
const root = process.cwd();
const tracked = execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
  .filter(f => !/\.(png|jpe?g|webp|gif|ico|ttf|woff2?|otf|mp4|zip|keystore|jks|p12|pdf)$/i.test(f))
  // The two guard files themselves (the older one spells the score's pattern).
  .filter(f => f !== 'src/test/hives-lovable-email-only-2026-12-19.test.ts' && !f.startsWith('src/test/hives-no-'));
const read = (f: string) => readFileSync(join(root, f), 'utf8');

describe('HivesDaily email is Lovable only', () => {
  it('no tracked file names an outside mail provider, its keys, or the old hive score (lock files included)', () => {
    expect(tracked.filter(f => BANNED.test(read(f)))).toEqual([]);
  });
  it('package.json has Lovable’s email package and no other mailer', () => {
    const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string>; devDependencies?: Record<string, string> };
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(deps['@lovable.dev/email-js']).toBe('0.17.0');
    expect(Object.keys(deps).filter(d => BANNED.test(d) || /nodemailer|mailgun|sendgrid|postmark|mailjet/i.test(d))).toEqual([]);
  });
  it('the server reads no mail key: only the Supabase and Lovable settings', () => {
    const server = tracked.filter(f => /^src\/(?!test\/).*\.(ts|tsx)$/.test(f));
    const names = new Set(server.flatMap(f => [...read(f).matchAll(/process\.env\[['"]([A-Z_]+)['"]\]/g)].map(m => m[1]!)));
    expect([...names].sort()).toEqual(['HIVES_EMAIL_HOOK_SECRET', 'LOVABLE_API_KEY', 'LOVABLE_CRON_SECRET', 'LOVABLE_CRON_SECRET_PREVIOUS', 'LOVABLE_MAIL_ORIGIN', 'LOVABLE_SEND_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_URL']);
  });
  it('LOVABLE_API_KEY stays on the server: only the Lovable email files read it, all server side', () => {
    const readers = tracked.filter(f => /^src\/(?!test\/)/.test(f) && read(f).includes('LOVABLE_API_KEY'));
    // Dec 24: plus the welcome app email, server only (send-email.ts, the transactional preview, the welcome action).
    expect(readers.sort()).toEqual(['src/lib/email-templates/send-email.ts', 'src/lib/hives-mail-relay.server.ts', 'src/lib/welcome-email.server.ts', 'src/routes/lovable/email/auth/preview.ts', 'src/routes/lovable/email/auth/webhook.ts', 'src/routes/lovable/email/transactional/preview.ts']);
  });
});
