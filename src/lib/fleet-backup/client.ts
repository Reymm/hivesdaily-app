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
