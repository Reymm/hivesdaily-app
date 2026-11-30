import { createFileRoute } from '@tanstack/react-router';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Content-Type': 'application/json' };
type Label = { active_ingredient?: string[]; openfda?: { brand_name?: string[]; generic_name?: string[]; substance_name?: string[] } };
export const Route = createFileRoute('/api/public/med-lookup')({
  server: { handlers: {
    OPTIONS: async () => new Response(null, { headers: CORS }),
    GET: async ({ request }) => {
      const q = (new URL(request.url).searchParams.get('q') ?? '').trim().replace(/["\\]/g, '').slice(0, 60);
      if (q.length < 2) return new Response(JSON.stringify({ labels: [] }), { headers: CORS });
      const s = encodeURIComponent(`openfda.brand_name:"${q}" openfda.generic_name:"${q}"`);
      try {
        const res = await fetch(`https://api.fda.gov/drug/label.json?search=${s}&limit=5`);
        if (res.status === 404) return new Response(JSON.stringify({ labels: [] }), { headers: CORS });
        if (!res.ok) { console.error('openFDA', res.status); return new Response(JSON.stringify({ error: 'Live label search is busy. Try again in a minute.' }), { status: 502, headers: CORS }); }
        const body = await res.json() as { results?: Label[] };
        const labels = (body.results ?? []).map(r => ({
          brand: r.openfda?.brand_name?.[0] ?? r.openfda?.generic_name?.[0] ?? q,
          ingredients: [...(r.openfda?.substance_name ?? []), ...(r.openfda?.generic_name ?? []), ...(r.active_ingredient ?? [])].map(x => x.slice(0, 400)),
        }));
        return new Response(JSON.stringify({ labels }), { headers: { ...CORS, 'Cache-Control': 'public, max-age=86400' } });
      } catch (e) { console.error(e); return new Response(JSON.stringify({ error: 'Live label search is not reachable right now.' }), { status: 502, headers: CORS }); }
    },
  } },
});
