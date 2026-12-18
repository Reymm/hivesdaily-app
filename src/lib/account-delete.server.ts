/**
 * Deletes one user's cloud data and account. Shared by the web server function and the
 * /api/public/delete-account route the phone apps call (they have no server of their own).
 * Throws AccountDeleteError; `partial` is true when the backup was already removed but the
 * account itself was not, so the app never says "nothing was deleted" when something was.
 */
export class AccountDeleteError extends Error {
  constructor(message: string, readonly partial: boolean) { super(message); this.name = 'AccountDeleteError'; }
}
export async function deleteAccountData(userId: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error: rowError } = await supabaseAdmin.from('user_backups').delete().eq('user_id', userId);
  if (rowError) throw new AccountDeleteError('Could not delete your backup. Please try again.', false);
  const { error: consentError } = await supabaseAdmin.from('consent_events').delete().eq('user_id', userId);
  if (consentError) throw new AccountDeleteError('Could not delete your research consent records. Please try again.', true);
  const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (authError) throw new AccountDeleteError('Could not delete your account. Please try again.', true);
  // A second sweep once the account is gone: from here no device can write for it, so anything another device saved
  // while the deletion was running is removed too and cannot come back.
  for (const table of ['user_backups', 'consent_events'] as const) await supabaseAdmin.from(table).delete().eq('user_id', userId);
  return { ok: true as const };
}
/** The signed-in user behind a bearer token, or null. Used by the phone app route. */
export async function userFromBearer(header: string | null): Promise<string | null> {
  const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || token.split('.').length !== 3) return null;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}
