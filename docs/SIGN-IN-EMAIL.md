# HivesDaily: account emails (24 December 2026)

**Lovable's email only.** No other mail provider, mail key or mailer exists in this repo; a test checks every tracked file.

HivesDaily's accounts and logs are in its own Supabase project (`hfuhzuwzogycjtwosbck`), and they stay there. HivesDaily
has no Lovable project, and Lovable only sends email from a project with Lovable Cloud on. Cloud always comes with its own
backend, so putting HivesDaily itself in Lovable would split or move its users. The safe route keeps them apart:

1. HivesDaily's Supabase makes the code and link, as today, then calls a signed **Send Email hook**.
2. A small, mail-only Lovable project, "HivesDaily Mail", checks the signature and sends the branded email through Lovable
   (`src/lib/hives-mail-relay.server.ts`). Its own backend stays empty: no users, no logs, no key to HivesDaily's data.
3. After a first sign in, hivesdaily.com asks that project for the one welcome, with the person's own sign-in token.

| Email | When |
|---|---|
| Confirm your HivesDaily email (code and button) | a new address signs up |
| Sign in, reset, change of address, invite, code | the account asks for it |
| Welcome to HivesDaily, signed Matt | once per new account (email, Google or Apple), after its first sign in |

Sender: `Hives Daily <hello@hivesdaily.com>`, sending domain `notify.hivesdaily.com`. Language: English.

## What Matt does, in this order

1. Lovable: make a new project named HivesDaily Mail and paste `docs/lovable-email/LOVABLE-PROMPT.txt` as one message
   (credit cap 8, written in it). Leave the secret empty for now.
2. Lovable, Cloud, Emails: add the sending domain `notify.hivesdaily.com`. Its records go in at DNS exactly as Lovable
   shows them. Wait for Verified. Then publish and copy the `https://....lovable.app` address.
3. Supabase (HivesDaily project), Authentication, Hooks: add a Send Email hook, type HTTPS, address
   `<that address>/api/public/supabase-email-hook`. Generate the secret, but **do not enable the hook yet**.
4. Lovable: put that secret (`v1,whsec_...`) in as `HIVES_EMAIL_HOOK_SECRET`, and publish again.
5. Supabase: enable the hook, then sign up with a new address at once. One confirm email must arrive. If not, **turn the
   hook off**: Supabase goes straight back to sending as before. Nothing else changes.
6. Website host (Cloudflare Pages): add `LOVABLE_MAIL_ORIGIN` with the same address, and redeploy. A new account then gets one
   welcome after its first sign in, and none after the next.
7. Supabase, Authentication, Rate Limits: check the emails-per-hour limit is high enough for real sign ups.

While the hook is on, HivesDaily's sign-in emails depend on that Lovable project staying published.

`docs/supabase-email-templates/` holds the same emails as Supabase templates, for the time the hook is off. Regenerate with
`npx tsx scripts/export-supabase-email-templates.tsx`. The Lovable prompt is written by `node scripts/lovable-email-prompt.mjs`.
A test fails if either is out of step.
