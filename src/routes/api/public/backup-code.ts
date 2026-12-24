import { createFileRoute } from '@tanstack/react-router';

/**
 * Fleet backup code (set, peek, enter, claim) for the website and the phone apps alike. The phone apps are static
 * files with no server, so they call this on the hosted HivesDaily site with the user's own token, like
 * Delete my account. The code itself is never stored or logged here.
 */
const APP_ORIGINS = ['capacitor://localhost', 'https://localhost', 'http://localhost', 'ionic://localhost'];
function cors(origin: string | null) {
  return { 'Access-Control-Allow-Origin': origin && APP_ORIGINS.includes(origin) ? origin : APP_ORIGINS[0]!, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Vary': 'Origin', 'Content-Type': 'application/json' };
}
export const Route = createFileRoute('/api/public/backup-code')({
  server: { handlers: {
    OPTIONS: async ({ request }) => new Response(null, { status: 204, headers: cors(request.headers.get('origin')) }),
    // A browser visit or GET probe must get JSON too, never the site's page-not-found screen.
    GET: async ({ request }) => new Response(JSON.stringify({ ok: false, kind: 'method', message: 'This address only accepts POST.' }), { status: 405, headers: { ...cors(request.headers.get('origin')), Allow: 'POST, OPTIONS' } }),
    POST: async ({ request }) => {
      const headers = cors(request.headers.get('origin'));
      const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
      const raw = await request.text();
      // The welcome email (once per account, Lovable's email only, src/lib/fleet-welcome.ts). It never touches the backup code.
      if ((() => { try { return (JSON.parse(raw) as { action?: string }).action === 'welcome'; } catch { return false; } })()) {
        // HivesDaily's accounts are in its own Supabase, so the email leaves from the "HivesDaily Mail" Lovable project
        // when its published address is set (docs/SIGN-IN-EMAIL.md). Only a lovable.app address is ever called.
        const relay = (process.env['LOVABLE_MAIL_ORIGIN'] ?? '').trim().replace(/\/+$/, '');
        const apikey = process.env['SUPABASE_PUBLISHABLE_KEY'] || import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
        if (/^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(relay) && apikey) {
          const sent = await fetch(`${relay}/api/public/hives-welcome`, { method: 'POST', headers: { authorization: request.headers.get('authorization') ?? '', apikey, 'content-type': 'application/json' }, body: '{}' })
            .then(async r => ({ status: r.status, body: JSON.parse(await r.text()) as unknown })).catch(() => ({ status: 200, body: { ok: true, sent: false } }));
          return reply(sent.status, sent.body);
        }
        const { welcomeAction } = await import('@/lib/welcome-email.server');
        const r = await welcomeAction(request.headers.get('authorization'));
        return new Response(JSON.stringify(r.body), { status: r.status, headers });
      }
      const body = (() => { try { return JSON.parse(raw) as { action?: string; code?: string }; } catch { return {} as { action?: string; code?: string }; } })();
      const { userFromBearer } = await import('@/lib/account-delete.server');
      // A missing server setting (for example the service role key) must answer with JSON, never an error page.
      const userId = await userFromBearer(request.headers.get('authorization')).catch((e: unknown) => { console.error('auth check', e); return undefined; });
      if (userId === undefined) return new Response(JSON.stringify({ ok: false, kind: 'server', message: 'This service is not available on this website yet. Your logs on this device are safe.' }), { status: 503, headers });
      if (!userId) return reply(401, { ok: false, kind: 'server', message: 'Not signed in.' });
      const { BackupCodeError, claimCode, enterCode, peekCode, setCode } = await import('@/lib/fleet-backup/server');
      const { hivesAdmin } = await import('@/lib/backup-code.server');
      try {
        const { admin, serviceKey } = await hivesAdmin();
        const code = String(body.code ?? '');
        if (body.action === 'set') return reply(200, await setCode(admin, serviceKey, userId, code));
        if (body.action === 'peek') return reply(200, await peekCode(admin, serviceKey, userId, code));
        if (body.action === 'claim') return reply(200, await claimCode(admin, serviceKey, userId, code));
        if (body.action === 'enter') return reply(200, await enterCode(admin, serviceKey, userId, code));
        return reply(400, { ok: false, kind: 'bad-code', message: 'Unknown action.' });
      } catch (e) {
        if (e instanceof BackupCodeError) return reply(e.kind === 'too-many-tries' ? 429 : e.kind === 'server' ? 500 : 404, { ok: false, kind: e.kind, message: e.message });
        return reply(500, { ok: false, kind: 'server', message: 'Something went wrong. Try again.' });
      }
    },
  } },
});
