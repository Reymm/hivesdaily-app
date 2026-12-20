# HivesDaily: account emails (Lovable email only, Matt, 19 December 2026)

HivesDaily sends its account emails the same way as AERDaily and BroncDaily: through Lovable's email
service, never through an outside mail provider. There is no mail key in the app and none on the website host.

## How it works

1. The app asks the backend for the email: `signInWithOtp` (email code door) or `signUp` (email and password door),
   `resetPasswordForEmail` for Forgot password.
2. The backend hands the email to Lovable's email service, which calls this app's route
   `src/routes/lovable/email/auth/webhook.ts` (`createAuthEmailHandler` from `@lovable.dev/email-js`).
3. The route renders HivesDaily's branded template (`src/lib/email-templates/`) and Lovable sends it from
   `Hives Daily <hello@hivesdaily.com>`, verified sender domain `notify.hivesdaily.com`.

The route reads `LOVABLE_API_KEY` (and `LOVABLE_SEND_URL` if Lovable sets it) on the server only; Lovable provides them.

## One email per new account

A new account gets exactly ONE email: the signup template ("Welcome to HivesDaily — your sign-in code"), which is the
welcome and the way in together: the typed code first, the confirm button as the backup, then one gentle first step,
signed Matt, Helping Groups. No separate welcome email is sent from anywhere.

Other emails use the same look (`action-email.tsx`): sign in (magic link), reset password, change of email,
confirm it is you, invite. Every template shows the code where the backend gives one ({{ .Token }}).

Language: English. The backend sends one template to everyone, so it is in English (no mixed languages in one email).

## Until Lovable's email is set up for this project

Until the sender domain is verified in Lovable, the backend's default sign-in email still goes out (unbranded), so
sign in never breaks. Lovable setup steps for Matt are in the fleet REPORT.md (HivesDaily Round 10).

## Preview

`src/routes/lovable/email/auth/preview.ts` renders any template for Lovable's email preview (needs the Lovable key as the bearer).

## 20 Dec 2026: branded emails without a Lovable project

HivesDaily has no Lovable project, so Lovable's email service cannot call `/lovable/email/auth/webhook` for it. Until
that changes, HivesDaily's own Supabase project sends the account emails. To make them the branded ones at no cost and
with no other mail service, paste each file in `docs/supabase-email-templates/` into the matching template in the
Supabase project (Authentication, Emails, Templates) with the subject in `SUBJECTS.md`. The sign-up template
("Confirm signup") is the ONE welcome email; no other welcome is sent. Regenerate the files with
`npx tsx scripts/export-supabase-email-templates.tsx`; a test fails if they fall out of step with the source.

Supabase's built-in mail server only delivers to the project team's own addresses and at a low hourly limit. If the
project has no custom mail server (Authentication, Emails, SMTP settings), real users will not receive their codes.
