/**
 * Fleet backup code, app side: the website calls its own server, the phone apps call the hosted
 * site (they are static files with no server), with the user's own sign-in token. Same route,
 * same answers on both surfaces.
 */
export const BACKUP_CODE_ROUTE = '/api/public/backup-code';
export type BackupCodeAction = 'set' | 'peek' | 'claim';
export type BackupCodeAnswer =
  | { ok: true; same?: boolean; moved?: boolean; backup?: { data: unknown; updated_at: string } | null }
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
