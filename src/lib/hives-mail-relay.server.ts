/**
 * HivesDaily's mail relay. HivesDaily's accounts and logs live in its own Supabase project and stay there. A small
 * Lovable project ("HivesDaily Mail") runs this file only to send HivesDaily's emails through Lovable's email service.
 * It has no users, no logs and no key to HivesDaily's data.
 *
 * supabaseEmailHook: Supabase Auth's "Send Email" hook calls it for every account email, signed (Standard Webhooks) with
 *   the secret Supabase makes (HIVES_EMAIL_HOOK_SECRET). A call without that signature sends nothing.
 * hivesWelcome: the one welcome, after a person's first sign in. The person's own sign-in token is checked with
 *   HivesDaily's Supabase, and the once-only mark goes on that person's own account with that same token.
 * No code, link, token or address is ever logged. Server only.
 */
import * as React from 'react';
import { EMAIL_SUBJECTS, EMAIL_TEMPLATES, TEMPLATES } from './email-templates/registry';
import { HIVES } from './email-templates/hives-brand';
import { runWelcome } from './fleet-welcome';

export const HIVES_BACKEND = 'https://hfuhzuwzogycjtwosbck.supabase.co';
const SENDER_DOMAIN = 'notify.hivesdaily.com';
const json = (status: number, body: unknown, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
/** The answer shape Supabase Auth reads from a hook. */
const hookError = (status: number, message: string, headers = {}) => json(status, { error: { http_code: status, message } }, headers);

async function send(to: string, subject: string, element: React.ReactElement, key: string, label: string, essential: boolean) {
  const [{ render }, { sendLovableEmail }] = await Promise.all([import('@react-email/render'), import('@lovable.dev/email-js')]);
  await sendLovableEmail({
    to, from: { name: HIVES.fromName, address: HIVES.fromAddress }, sender_domain: SENDER_DOMAIN, subject,
    html: await render(element), text: await render(element, { plainText: true }),
    purpose: 'transactional', label, idempotency_key: key, ...(essential ? { essential: true } : {}),
  }, { apiKey: process.env['LOVABLE_API_KEY']!, sendUrl: process.env['LOVABLE_SEND_URL'] });
}

/** Standard Webhooks: HMAC-SHA256 over "id.timestamp.body", at most five minutes old. */
export async function signedBySupabase(raw: string, headers: Headers, secret: string, now = Date.now()): Promise<boolean> {
  const id = headers.get('webhook-id'), at = headers.get('webhook-timestamp'), given = headers.get('webhook-signature');
  if (!id || !at || !given || !(Math.abs(now / 1000 - Number(at)) <= 300)) return false;
  let bytes: Uint8Array<ArrayBuffer>;
  try { bytes = Uint8Array.from(atob(secret.trim().replace(/^v1,/, '').replace(/^whsec_/, '')), c => c.charCodeAt(0)); } catch { return false; }
  if (bytes.length < 16) return false;
  const key = await crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  for (const part of given.split(' ')) {
    const [version, sig] = part.split(',');
    if (version !== 'v1' || !sig) continue;
    try { if (await crypto.subtle.verify('HMAC', key, Uint8Array.from(atob(sig), c => c.charCodeAt(0)), new TextEncoder().encode(`${id}.${at}.${raw}`))) return true; } catch { /* not base64 */ }
  }
  return false;
}

type HookBody = {
  user?: { email?: string; new_email?: string };
  email_data?: { token?: string; token_hash?: string; redirect_to?: string; email_action_type?: string; token_new?: string; token_hash_new?: string };
};
export type OutMail = { to: string; type: string; token: string; url: string | undefined };

/** Which emails one hook call means. An empty list: a type HivesDaily does not send. */
export function mailsOf(body: HookBody): OutMail[] {
  const d = body.email_data ?? {}, kind = d.email_action_type ?? '', type = kind === 'email' ? 'magiclink' : kind;
  if (!(type in EMAIL_TEMPLATES)) return [];
  const url = (hash: string | undefined) => hash ? `${HIVES_BACKEND}/auth/v1/verify?${new URLSearchParams({ token: hash, type: kind, redirect_to: d.redirect_to || 'https://hivesdaily.com' })}` : undefined;
  const to = body.user?.email ?? '', next = body.user?.new_email ?? '';
  if (type === 'reauthentication') return to ? [{ to, type, token: d.token ?? '', url: undefined }] : [];
  if (type !== 'email_change') return to ? [{ to, type, token: d.token ?? '', url: url(d.token_hash) }] : [];
  // Supabase's field names are crossed here on purpose (its docs say so): the current address gets token with
  // token_hash_new, the new address gets token_new with token_hash. With one code only, it goes to the new address.
  if (!next) return [];
  if (d.token && d.token_new && d.token_hash && d.token_hash_new && to) return [{ to, type, token: d.token, url: url(d.token_hash_new) }, { to: next, type, token: d.token_new, url: url(d.token_hash) }];
  return [{ to: next, type, token: d.token_new || d.token || '', url: url(d.token_hash || d.token_hash_new) }];
}

const OTHER_KINDS = /_notification$/;
export async function supabaseEmailHook(request: Request): Promise<Response> {
  const secret = process.env['HIVES_EMAIL_HOOK_SECRET'] ?? '';
  if (!secret || !process.env['LOVABLE_API_KEY']) return hookError(500, 'Email is not set up yet.');
  const raw = await request.text();
  if (!(await signedBySupabase(raw, request.headers, secret))) return hookError(401, 'Not signed.');
  let body: HookBody;
  try { body = JSON.parse(raw) as HookBody; } catch { return hookError(500, 'Bad message.'); }
  const mails = mailsOf(body);
  if (!mails.length) return OTHER_KINDS.test(body.email_data?.email_action_type ?? '') ? json(200, {}) : hookError(500, 'No email for this action.');
  try {
    await Promise.all(mails.map((m, i) => send(m.to, EMAIL_SUBJECTS[m.type]!, React.createElement(EMAIL_TEMPLATES[m.type]!, {
      siteName: HIVES.name, siteUrl: 'https://hivesdaily.com', recipient: m.to, confirmationUrl: m.url, token: m.token, email: m.to, newEmail: body.user?.new_email,
    }), `auth-${request.headers.get('webhook-id')}-${i}`, m.type, true)));
    return json(200, {});
  } catch (e) {
    const status = (e as { status?: number }).status;
    console.error('hives email', status ?? 'failed');
    // Supabase tries again only for 429 and 503, and only with a retry-after header. The key above stops doubles.
    return status === 429 || status === 503 ? hookError(status, 'Please try again in a moment.', { 'retry-after': '2' }) : hookError(500, 'The email could not be sent. Please try again.');
  }
}

type HivesUser = { id?: string; email?: string; created_at?: string; is_anonymous?: boolean; app_metadata?: Record<string, unknown>; user_metadata?: Record<string, unknown> };
export async function hivesWelcome(request: Request): Promise<Response> {
  const authorization = request.headers.get('authorization') ?? '', apikey = request.headers.get('apikey') ?? '';
  if (!/^Bearer [^.\s]+\.[^.\s]+\.[^.\s]+$/.test(authorization) || !apikey) return json(401, { ok: false, kind: 'server', message: 'Not signed in.' });
  const call = (init: RequestInit = {}) => fetch(`${HIVES_BACKEND}/auth/v1/user`, { ...init, headers: { authorization, apikey, 'content-type': 'application/json' } });
  try {
    const res = await call();
    const user = res.ok ? await res.json() as HivesUser : null;
    if (!user?.id) return json(401, { ok: false, kind: 'server', message: 'Not signed in.' });
    const answer = await runWelcome({
      now: () => Date.now(),
      async setMeta(_id, meta) { const r = await call({ method: 'PUT', body: JSON.stringify({ data: { fleet_welcomed: meta['fleet_welcomed'] ?? null } }) }); if (!r.ok) throw new Error(`mark ${r.status}`); },
      send: (to, key) => { const t = TEMPLATES['welcome']!; return send(to, String(t.subject), React.createElement(t.component), key, 'welcome', false); },
    }, { ...user, id: user.id, app_metadata: { fleet_welcomed: user.app_metadata?.['fleet_welcomed'] ?? user.user_metadata?.['fleet_welcomed'] } }, Boolean(process.env['LOVABLE_API_KEY']));
    return json(200, answer);
  } catch (e) { console.error('hives welcome', e instanceof Error ? e.message : 'failed'); return json(200, { ok: true, sent: false }); }
}
