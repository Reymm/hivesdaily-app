/**
 * HivesDaily's account emails (src/lib/fleet-backup/email-code.ts). Server only. Needs RESEND_API_KEY and FLEET_EMAIL_FROM.
 * A new account gets exactly ONE email, the branded welcome signed by Matt (with the sign-in code, or with the button that
 * confirms an email and password sign up), and is marked welcomed before it is sent, so retries, a second tab or a second
 * sign up send nothing more. Without a mailer: 'no-mailer', the app uses the backend's own email, and no welcome goes out.
 */
import { adminEmailDeps, resendMailer, sendEmailCode, sendPasswordSignup, sendWelcome, type AppMail, type EmailLang } from '@/lib/fleet-backup/email-code';
import { HIVES_MAIL_BRAND } from '@/lib/hives-mail-brand';

const LANGS: EmailLang[] = ['en', 'fr'];
const NO_MAILER = { status: 503, body: { ok: false, kind: 'no-mailer', message: 'No mailer.' } };

/** HivesDaily's mail settings: its own logo and colours, the welcome on, signed Matt / Helping Groups. */
export const hivesMail = (lang: EmailLang): AppMail => ({ name: 'HivesDaily', community: false, lang, brand: HIVES_MAIL_BRAND, welcome: true, team: 'Helping Groups' });

/** A confirm link may only lead back over https or to the phone app's own scheme. */
export function safeRedirect(x: unknown): string | null {
  if (typeof x !== 'string' || x.length > 300) return null;
  try {
    const u = new URL(x);
    return u.protocol === 'https:' || u.protocol === 'com.hivesdaily.app:' ? u.toString() : null;
  } catch { return null; }
}

type Body = { action?: string; email?: unknown; lang?: unknown; password?: unknown; redirectTo?: unknown };

/** Answers the email actions on the account route, or null for any other action. */
export async function emailAction(body: Body, authorization: string | null = null): Promise<{ status: number; body: unknown } | null> {
  if (body.action !== 'email-code' && body.action !== 'welcome' && body.action !== 'password-signup') return null;
  const key = (process.env['RESEND_API_KEY'] ?? '').trim(), from = (process.env['FLEET_EMAIL_FROM'] ?? '').trim();
  const ready = Boolean(key && from);
  const lang = (LANGS as unknown[]).includes(body.lang) ? body.lang as EmailLang : 'en';
  try {
    if (body.action === 'welcome') {
      // Signed in people only, once per account: Google or Apple sign ins land here. Without a mailer nothing is sent.
      const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
      if (!ready || !token) return { status: 200, body: { ok: true, sent: false } };
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (error || !data.user) return { status: 401, body: { ok: false, kind: 'server', message: 'Not signed in.' } };
      return { status: 200, body: await sendWelcome(adminEmailDeps(supabaseAdmin.auth.admin as never, resendMailer(key, from)), hivesMail(lang), data.user, true) };
    }
    if (!ready) return NO_MAILER;
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const deps = adminEmailDeps(supabaseAdmin.auth.admin as never, resendMailer(key, from));
    if (body.action === 'password-signup') {
      const redirectTo = safeRedirect(body.redirectTo);
      if (!redirectTo) return { status: 400, body: { ok: false, kind: 'server', message: 'Bad link.' } };
      const r = await sendPasswordSignup(deps, hivesMail(lang), body.email, body.password, redirectTo, true);
      return { status: r.ok ? 200 : r.kind === 'taken' ? 409 : r.kind === 'bad-email' || r.kind === 'weak' ? 400 : 503, body: r };
    }
    const r = await sendEmailCode(deps, hivesMail(lang), body.email, true);
    return { status: r.ok ? 200 : r.kind === 'too-many' ? 429 : r.kind === 'bad-email' ? 400 : 503, body: r };
  } catch (e) {
    console.error('email', e instanceof Error ? e.message : 'failed');
    return body.action === 'welcome' ? { status: 200, body: { ok: true, sent: false } } : { status: 500, body: { ok: false, kind: 'server', message: 'Something went wrong. Try again.' } };
  }
}
