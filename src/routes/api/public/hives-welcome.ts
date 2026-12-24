import { createFileRoute } from '@tanstack/react-router';

/** The one HivesDaily welcome email, asked for by hivesdaily.com (src/lib/hives-mail-relay.server.ts). Used on the "HivesDaily Mail" Lovable project. */
export const Route = createFileRoute('/api/public/hives-welcome')({
  server: { handlers: {
    GET: async () => Response.json({ ok: false, message: 'POST only.' }, { status: 405 }),
    POST: async ({ request }) => (await import('@/lib/hives-mail-relay.server')).hivesWelcome(request),
  } },
});
