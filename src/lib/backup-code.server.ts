/** HivesDaily's admin calls for the fleet backup code (src/lib/fleet-backup/server.ts). Server only. */
import type { AdminApi } from '@/lib/fleet-backup/server';

export async function hivesAdmin(): Promise<{ admin: AdminApi; serviceKey: string }> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? '';
  if (!serviceKey) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY');
  const admin: AdminApi = {
    async getUser(id) { const { data, error } = await supabaseAdmin.auth.admin.getUserById(id); if (error) return null; return data.user; },
    async listUsers(page, perPage) { const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage }); if (error) throw error; return data.users; },
    async setAppMetadata(id, meta) { const { error } = await supabaseAdmin.auth.admin.updateUserById(id, { app_metadata: meta }); if (error) throw error; },
    async readBackup(id) { const { data, error } = await supabaseAdmin.from('user_backups').select('data,updated_at').eq('user_id', id).maybeSingle(); if (error) throw error; return data; },
    async moveAccount(from, to) {
      const { error: c } = await supabaseAdmin.from('consent_events').update({ user_id: to }).eq('user_id', from); if (c) throw c;
      const { error: b } = await supabaseAdmin.from('user_backups').delete().eq('user_id', from); if (b) throw b;
      const { error: u } = await supabaseAdmin.auth.admin.deleteUser(from); if (u) throw u;
    },
  };
  return { admin, serviceKey };
}
