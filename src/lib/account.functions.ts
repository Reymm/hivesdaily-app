import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

/** Permanently deletes the signed-in user's cloud backup and account (web). The phone apps use /api/public/delete-account. */
export const deleteMyAccount = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { deleteAccountData, AccountDeleteError } = await import('./account-delete.server');
    try { return await deleteAccountData(context.userId); }
    catch (e) { if (e instanceof AccountDeleteError && e.partial) return { ok: false as const, partial: true, message: e.message }; throw e; }
  });
