import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { loadNews, newsFileUrl, newsFiles, parseNews, NEWS, sortedNews } from '@/lib/aerd-news';

const BASE = 'https://example.supabase.co';
const item = (title: string) => ({ tag: 'Research', title, summary: 'A summary.', sourceName: 'A source', sourceUrl: 'https://example.org/a', date: '2026-11' });
const respond = (map: Record<string, unknown>) => vi.fn(async (url: string) => {
  const file = url.split('/').pop()!;
  if (!(file in map)) return new Response('not found', { status: 404 });
  const v = map[file];
  return v === 'BAD' ? new Response('{not json', { status: 200 }) : new Response(JSON.stringify(v), { status: 200 });
}) as unknown as typeof fetch;

describe('live news', () => {
  it('builds public URLs in the app-content bucket and tries the picked country first', () => {
    expect(newsFileUrl('news.json', BASE + '/')).toBe(`${BASE}/storage/v1/object/public/app-content/news.json`);
    expect(newsFiles('GB')).toEqual(['news-gb.json', 'news.json']);
    expect(newsFiles('other')).toEqual(['news.json']);
    expect(newsFiles('')).toEqual(['news.json']);
  });
  it('uses the country file when it is there', async () => {
    const f = respond({ 'news-au.json': [item('Australia story')], 'news.json': [item('Shared story')] });
    expect(await loadNews('AU', { fetchImpl: f, base: BASE })).toMatchObject({ source: 'news-au.json', items: [{ title: 'Australia story' }] });
  });
  it('falls back to news.json, then to the built-in list, on any failure', async () => {
    expect(await loadNews('AU', { fetchImpl: respond({ 'news.json': [item('Shared story')] }), base: BASE })).toMatchObject({ source: 'news.json' });
    expect(await loadNews('AU', { fetchImpl: respond({ 'news-au.json': 'BAD', 'news.json': [] }), base: BASE })).toEqual({ source: 'built-in', items: sortedNews() });
    const offline = vi.fn(async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
    expect((await loadNews('CA', { fetchImpl: offline, base: BASE })).source).toBe('built-in');
    const unused = respond({});
    expect((await loadNews('CA', { fetchImpl: unused, base: undefined })).source).toBe('built-in');
    expect(unused).not.toHaveBeenCalled();
  });
  it('shares one time budget across both files, then falls back', async () => {
    const hang = vi.fn(() => new Promise<Response>(() => {})) as unknown as typeof fetch;
    const t0 = Date.now();
    const r = await loadNews('NZ', { fetchImpl: hang, base: BASE, timeoutMs: 60 });
    expect(r.source).toBe('built-in');
    expect(hang).toHaveBeenCalledTimes(1);
    expect(Date.now() - t0).toBeLessThan(200);
    // a slow country file uses up part of the budget; news.json only gets what is left
    let calls = 0;
    const slowThenHang = vi.fn((url: string) => { calls++; return url.endsWith('news-nz.json') ? new Promise<Response>(res => setTimeout(() => res(new Response('nope', { status: 404 })), 40)) : new Promise<Response>(() => {}); }) as unknown as typeof fetch;
    const t1 = Date.now();
    expect((await loadNews('NZ', { fetchImpl: slowThenHang, base: BASE, timeoutMs: 80 })).source).toBe('built-in');
    expect(calls).toBe(2);
    expect(Date.now() - t1).toBeLessThan(160);
  });
  it('a country file replaces the shared list, never merged', async () => {
    const f = respond({ 'news-ie.json': [item('Ireland only')], 'news.json': [item('Shared story')] });
    const r = await loadNews('IE', { fetchImpl: f, base: BASE });
    expect(r.items.map(i => i.title)).toEqual(['Ireland only']);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('drops invalid items and never accepts an empty list', () => {
    expect(parseNews([{ title: 'no link' }])).toBeNull();
    expect(parseNews({ items: [item('ok'), { ...item('http'), sourceUrl: 'http://x' }] })).toHaveLength(1);
    expect(parseNews([])).toBeNull();
  });
  it('the News page renders the built-in list at once, never blank', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const { NewsPage } = await import('@/components/aerd/news');
    render(<NewsPage />);
    expect(screen.getByText(NEWS[0]!.title)).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole('article').length).toBe(NEWS.length));
    vi.unstubAllGlobals();
  });
});
