import { createFileRoute } from '@tanstack/react-router';

/**
 * Delete my account for the phone apps. The packaged app is static files with no server, so it calls
 * this route on the hosted HivesDaily site with the user's own bearer token. Only the app's own
 * webview origins may call it from a browser context.
 */
const APP_ORIGINS = ['capacitor://localhost', 'https://localhost', 'http://localhost', 'ionic://localhost'];
function cors(origin: string | null) {
  return { 'Access-Control-Allow-Origin': origin && APP_ORIGINS.includes(origin) ? origin : APP_ORIGINS[0]!, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Vary': 'Origin', 'Content-Type': 'application/json' };
}
export const Route = createFileRoute('/api/public/delete-account')({
  server: { handlers: {
    OPTIONS: async ({ request }) => new Response(null, { status: 204, headers: cors(request.headers.get('origin')) }),
    // A browser visit or GET probe must get JSON too, never the site's page-not-found screen.
    GET: async ({ request }) => new Response(JSON.stringify({ ok: false, kind: 'method', message: 'This address only accepts POST.' }), { status: 405, headers: { ...cors(request.headers.get('origin')), Allow: 'POST, OPTIONS' } }),
    POST: async ({ request }) => {
      const headers = cors(request.headers.get('origin'));
      const { deleteAccountData, userFromBearer, AccountDeleteError } = await import('@/lib/account-delete.server');
      // A missing server setting (for example the service role key) must answer with JSON, never an error page.
      const userId = await userFromBearer(request.headers.get('authorization')).catch((e: unknown) => { console.error('auth check', e); return undefined; });
      if (userId === undefined) return new Response(JSON.stringify({ ok: false, partial: false, message: 'This service is not available on this website yet. Your logs on this device are safe.' }), { status: 503, headers });
      if (!userId) return new Response(JSON.stringify({ ok: false, partial: false, message: 'Not signed in.' }), { status: 401, headers });
      try { await deleteAccountData(userId); return new Response(JSON.stringify({ ok: true }), { headers }); }
      catch (e) {
        const partial = e instanceof AccountDeleteError && e.partial;
        return new Response(JSON.stringify({ ok: false, partial, message: e instanceof Error ? e.message : 'Could not delete your account.' }), { status: 500, headers });
      }
    },
  } },
});
