/**
 * Writes docs/lovable-email/LOVABLE-PROMPT.txt: the ONE message for the new, mail-only Lovable project "HivesDaily Mail",
 * with this repo's email files word for word. Run: node scripts/lovable-email-prompt.mjs (a test checks it).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const FILES = [
  'src/lib/email-templates/hives-brand.tsx', 'src/lib/email-templates/action-email.tsx', 'src/lib/email-templates/signup.tsx',
  'src/lib/email-templates/welcome.tsx', 'src/lib/email-templates/registry.ts', 'src/lib/fleet-welcome.ts',
  'src/lib/hives-mail-relay.server.ts', 'src/routes/api/public/supabase-email-hook.ts', 'src/routes/api/public/hives-welcome.ts',
];

export function lovablePrompt() {
  return `Make this new project "HivesDaily Mail" in ONE pass. It only sends HivesDaily's emails through Lovable's email service. Do everything below, then stop.

CREDIT CAP: 8 credits for this whole job. No planning round, no extra features, no automatic fix loop. If one fix does not make the build pass, or the cap is near, stop and report where you are.

RULES
- HivesDaily's users and logs live in another backend and stay there. Do not import, copy, connect or ask for them.
- Lovable Cloud is on here only because Lovable email needs it. Create no tables, no sign-in, no users, no storage and no Edge Functions.
- Lovable email only. Add no other mail provider, mail key or mail package.

DO
1. TanStack Start app. Its one page is plain white with the words "HivesDaily Mail" and noindex. Nothing else.
2. Add the packages @lovable.dev/email-js at exactly 0.17.0, @react-email/components and @react-email/render.
3. Create exactly the ${FILES.length} files at the end, word for word.
4. Turn on Lovable email for app emails, with the sender Hives Daily <hello@hivesdaily.com> and the sending domain notify.hivesdaily.com. If the domain is not verified yet, leave the code as it is and tell me.
5. Ask me for one server secret named HIVES_EMAIL_HOOK_SECRET. I type it in the secrets box myself. Never print it, and never put it in code.

CHECK, then answer in one short list
- The build passes.
- GET /api/public/supabase-email-hook and GET /api/public/hives-welcome answer JSON with status 405.
- POST to /api/public/hives-welcome with no sign-in token answers 401. POST to /api/public/supabase-email-hook with no signature answers 401, or 500 while the secret is not set. Neither sends an email.
- Nothing was published. I publish myself.

FILES
${FILES.map(f => `\n===== ${f} =====\n${readFileSync(f, 'utf8').trimEnd()}\n`).join('')}
===== END =====
`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  mkdirSync('docs/lovable-email', { recursive: true });
  writeFileSync('docs/lovable-email/LOVABLE-PROMPT.txt', lovablePrompt());
}
