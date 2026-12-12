/** HivesDaily's own sign-in and welcome emails (src/lib/fleet-backup/email-code.ts). Server only. Needs RESEND_API_KEY and FLEET_EMAIL_FROM. */
import { adminEmailDeps, resendMailer, sendEmailCode, sendWelcome, type EmailLang } from '@/lib/fleet-backup/email-code';

const APP = { name: 'HivesDaily', community: false, langs: ['en', 'fr'] as EmailLang[] };

/** Answers the email actions on the account route, or null for any other action. */
export async function emailAction(body: { action?: string; email?: unknown; lang?: unknown }, authorization: string | null): Promise<{ status: number; body: unknown } | null> {
  if (body.action !== 'email-code' && body.action !== 'welcome') return null;
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const key = (process.env['RESEND_API_KEY'] ?? '').trim(), from = (process.env['FLEET_EMAIL_FROM'] ?? '').trim();
    const lang = (APP.langs as unknown[]).includes(body.lang) ? body.lang as EmailLang : APP.langs[0]!;
    const app = { name: APP.name, community: APP.community, lang };
    const deps = adminEmailDeps(supabaseAdmin.auth.admin as never, resendMailer(key, from));
    if (body.action === 'email-code') {
      const r = await sendEmailCode(deps, app, body.email, Boolean(key && from));
      return { status: r.ok ? 200 : r.kind === 'too-many' ? 429 : r.kind === 'bad-email' ? 400 : 503, body: r };
    }
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) return { status: 401, body: { ok: false, kind: 'server', message: 'Not signed in.' } };
    return { status: 200, body: await sendWelcome(deps, app, data.user, Boolean(key && from)) };
  } catch (e) {
    console.error('email', e instanceof Error ? e.message : 'failed');
    return { status: 500, body: { ok: false, kind: 'server', message: 'Something went wrong. Try again.' } };
  }
}
