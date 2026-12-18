/**
 * Fleet backup code, app side: the website calls its own server, the phone apps call the hosted
 * site (they are static files with no server), with the user's own sign-in token. Same route,
 * same answers on both surfaces.
 */
export const BACKUP_CODE_ROUTE = '/api/public/backup-code';
export type BackupCodeAction = 'set' | 'peek' | 'claim' | 'enter';
export type BackupCodeAnswer =
  | { ok: true; same?: boolean; moved?: boolean; backup?: { data: unknown; updated_at: string } | null; email?: string; token?: string }
  | { ok: false; kind: 'bad-code' | 'no-match' | 'too-many-tries' | 'server' | 'offline'; message: string };

export async function backupCodeCall(origin: string, token: string, action: BackupCodeAction, canonical: string, fetcher: typeof fetch = fetch): Promise<BackupCodeAnswer> {
  try {
    const res = await fetcher(`${origin.replace(/\/$/, '')}${BACKUP_CODE_ROUTE}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ action, code: canonical }),
    });
    const body = await res.json().catch(() => ({})) as BackupCodeAnswer;
    if (res.ok && body.ok) return body;
    return body.ok === false ? body : { ok: false, kind: 'server', message: 'Something went wrong. Try again.' };
  } catch { return { ok: false, kind: 'offline', message: 'No connection. Try again when you are online.' }; }
}

/** Accounts opened by backup code get an address on this reserved, undeliverable domain (see server.ts). Never shown. */
export const CODE_EMAIL_DOMAIN = 'backup-code.invalid';
export const isCodeEmail = (email: string | null | undefined) => Boolean(email && email.toLowerCase().endsWith(`@${CODE_EMAIL_DOMAIN}`));

/** A real sign in (email, Apple or Google), not the automatic account and not a backup code account. */
export function isSignedInUser(u: { is_anonymous?: boolean; email?: string | null; identities?: { provider: string }[] | null } | null | undefined): boolean {
  return Boolean(u && !u.is_anonymous && ((u.email && !isCodeEmail(u.email)) || (u.identities ?? []).some(i => i.provider !== 'anonymous' && i.provider !== 'email')));
}

export type EmailLinkType = 'signup' | 'magiclink' | 'email' | 'invite';
/**
 * The sign in link from the email, pasted (the link opened in another browser, or a phone app whose links open the
 * website). Finds the one-time token in it, or in the whole pasted email. Null when there is none.
 */
export function parseEmailLink(pasted: string): { tokenHash: string; type: EmailLinkType } | null {
  for (const raw of pasted.match(/https?:\/\/[^\s<>"')]+/g) ?? []) {
    let url: URL;
    try { url = new URL(raw.replace(/&amp;/g, '&')); } catch { continue; }
    const tokenHash = url.searchParams.get('token_hash') ?? url.searchParams.get('token');
    if (!tokenHash || tokenHash.length < 8 || tokenHash.startsWith('pkce_')) continue;
    const t = url.searchParams.get('type');
    const type: EmailLinkType = t === 'signup' || t === 'magiclink' || t === 'invite' ? t : 'email';
    return { tokenHash, type };
  }
  return null;
}
/** A typed email code: digits only (Supabase sends 6 by default; projects can choose up to 10). */
export function emailCodeOf(typed: string): string | null { const d = typed.replace(/[\s-]/g, ''); return /^\d{4,10}$/.test(d) ? d : null; }

/** The fleet's own sign-in email (email-code.ts on the server), through the same account route as the backup code. */
export type EmailCodeAnswer = { ok: true; sent?: boolean } | { ok: false; kind: 'bad-email' | 'too-many' | 'no-mailer' | 'server' | 'offline'; message: string };
export async function emailCodeCall(origin: string, body: { action: 'email-code'; email: string; mode: 'signup' | 'signin' | 'reset'; lang: string } | { action: 'welcome'; lang: string }, token?: string | null, fetcher: typeof fetch = fetch): Promise<EmailCodeAnswer> {
  try {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token) headers['authorization'] = `Bearer ${token}`;
    const res = await fetcher(`${origin.replace(/\/$/, '')}${BACKUP_CODE_ROUTE}`, { method: 'POST', headers, body: JSON.stringify(body) });
    const answer = await res.json().catch(() => ({})) as EmailCodeAnswer;
    if (answer && typeof answer === 'object' && 'ok' in answer) return answer;
    return { ok: false, kind: 'no-mailer', message: 'no answer' };
  } catch { return { ok: false, kind: 'offline', message: 'No connection. Try again when you are online.' }; }
}

/**
 * Email and password sign up through the app's own mailer, so the new account gets ONE email: the welcome with the
 * confirm button. 'no-mailer' (or no answer) means the server cannot send it, and the caller uses the backend's own
 * sign up instead. The password goes to the app's own server over https and is never stored or logged there.
 */
export async function passwordSignupCall(origin: string, body: { email: string; password: string; redirectTo: string; lang: string }, fetcher: typeof fetch = fetch): Promise<'confirm' | 'taken' | 'weak' | 'bad-email' | 'no-mailer'> {
  try {
    const res = await fetcher(`${origin.replace(/\/$/, '')}${BACKUP_CODE_ROUTE}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'password-signup', ...body }) });
    const answer = await res.json().catch(() => ({})) as { ok?: unknown; kind?: unknown };
    if (answer.ok === true) return 'confirm';
    return answer.kind === 'taken' || answer.kind === 'weak' || answer.kind === 'bad-email' ? answer.kind : 'no-mailer';
  } catch { return 'no-mailer'; }
}

/** Tokens handed back by an Apple or Google sign in that finished in the system browser (implicit flow: in the #hash). */
export function oauthTokensOf(url: string): { access_token: string; refresh_token: string } | null {
  const i = url.indexOf('#'); if (i < 0) return null;
  const p = new URLSearchParams(url.slice(i + 1));
  const a = p.get('access_token'), r = p.get('refresh_token');
  return a && r ? { access_token: a, refresh_token: r } : null;
}

/** What a password sign up did: the address already has an account (nothing was created), it is signed in at once, or it must confirm by email first. */
export function signUpOutcome(data: { user?: { identities?: unknown[] | null } | null; session?: unknown } | null): 'confirm' | 'signed-in' | 'taken' {
  if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return 'taken';
  return data?.session ? 'signed-in' : 'confirm';
}
