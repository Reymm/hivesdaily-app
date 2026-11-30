import { createFileRoute } from '@tanstack/react-router';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Content-Type': 'application/json' };
type Nut = { nutrientId?: number; nutrientName?: string; value?: number };
const pick = (n: Nut[], ids: number[]) => { const f = n.find(x => ids.includes(x.nutrientId ?? -1)); return typeof f?.value === 'number' ? f.value : null; };
export const Route = createFileRoute('/api/public/food-lookup')({
  server: { handlers: {
    OPTIONS: async () => new Response(null, { headers: CORS }),
    GET: async ({ request }) => {
      const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 80);
      if (q.length < 2) return new Response(JSON.stringify({ foods: [] }), { headers: CORS });
      const key = process.env['FDC_API_KEY'];
      if (!key) return new Response(JSON.stringify({ error: 'Live results are unavailable right now. The built in list above still works.' }), { headers: CORS });
      try {
        const res = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(q)}&pageSize=5&api_key=${key}`);
        if (!res.ok) { console.error('USDA', res.status); return new Response(JSON.stringify({ error: 'Live food search is busy. Try again in a minute.' }), { status: 502, headers: CORS }); }
        const body = await res.json() as { foods?: { fdcId: number; description: string; dataType?: string; foodNutrients?: Nut[] }[] };
        const foods = (body.foods ?? []).map(f => { const n = f.foodNutrients ?? []; return {
          fdcId: f.fdcId, name: f.description, dataType: f.dataType ?? '',
          linoleic: pick(n, [1269, 1316]), ala: pick(n, [1404, 1270]), epa: pick(n, [1278]), dha: pick(n, [1272]),
        }; });
        return new Response(JSON.stringify({ foods }), { headers: { ...CORS, 'Cache-Control': 'public, max-age=86400' } });
      } catch (e) { console.error(e); return new Response(JSON.stringify({ error: 'Live food search is not reachable right now.' }), { status: 502, headers: CORS }); }
    },
  } },
});
