/**
 * Delete my account, from the web or the phone apps. The web calls the server function; the phone apps are
 * static files with no server, so they call /api/public/delete-account on the hosted HivesDaily site.
 * Nothing on the phone changes until the server says the account is gone (see removeAccountFlow).
 */
// The hosted HivesDaily site: the phone apps call its server for Delete my account and the backup code,
// exactly as the website calls its own. VITE_HOSTED_ORIGIN can point a test build elsewhere.
export const HOSTED_ORIGIN: string = (import.meta.env?.['VITE_HOSTED_ORIGIN'] as string | undefined) || 'https://hivesdaily.com';
export const DELETE_ROUTE = '/api/public/delete-account';

export type DeleteOutcome =
  | { ok: true }
  | { ok: false; partial: boolean; message: string };

export const DELETE_UNAVAILABLE = 'Deleting your account from the phone app is not available yet. Nothing was deleted. Email us and we will delete it for you.';
/** The website's own server could not be reached or is not set up yet: nothing was deleted, and the person is told how to get it done. */
export const DELETE_UNAVAILABLE_WEB = 'Deleting your account is not available on this website right now. Nothing was deleted. Email us and we will delete it for you.';
export const DELETE_FAILED = 'Could not delete your account. Nothing was deleted. Check your connection and try again.';
export const DELETE_PARTIAL = 'Your online backup was deleted, but your account could not be removed. Nothing on this phone was changed. Try again.';

/** Phone app path: POST with the user's own token. Pure apart from fetch, so it can be tested. */
export async function deleteViaRoute(origin: string, token: string, fetcher: typeof fetch = fetch): Promise<DeleteOutcome> {
  if (!origin) return { ok: false, partial: false, message: DELETE_UNAVAILABLE };
  try {
    const res = await fetcher(`${origin.replace(/\/$/, '')}${DELETE_ROUTE}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' } });
    const body = await res.json().catch(() => ({})) as { ok?: boolean; partial?: boolean };
    if (res.ok && body.ok) return { ok: true };
    return body.partial ? { ok: false, partial: true, message: DELETE_PARTIAL } : { ok: false, partial: false, message: DELETE_FAILED };
  } catch { return { ok: false, partial: false, message: DELETE_FAILED }; }
}

/**
 * The whole Delete my account flow. Backup is turned off and the phone is wiped only after the server
 * confirms; a failure leaves backup, consent records and every log exactly as they were.
 */
export async function removeAccountFlow(deps: { deleteRemote: () => Promise<DeleteOutcome>; onDeleted: () => Promise<void> }): Promise<DeleteOutcome> {
  let outcome: DeleteOutcome;
  try { outcome = await deps.deleteRemote(); } catch { outcome = { ok: false, partial: false, message: DELETE_FAILED }; }
  if (outcome.ok) await deps.onDeleted();
  return outcome;
}
