import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

/** Permanently deletes the signed-in user's cloud backup and account. */
export const deleteMyAccount = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const userId = context.userId;
    const { error: rowError } = await supabaseAdmin.from('user_backups').delete().eq('user_id', userId);
    if (rowError) throw new Error('Could not delete your backup. Please try again.');
    const { error: consentError } = await supabaseAdmin.from('consent_events').delete().eq('user_id', userId);
    if (consentError) throw new Error('Could not delete your research consent records. Please try again.');
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authError) throw new Error('Could not delete your account. Please try again.');
    return { ok: true };
  });
