// AERDaily's shipped structure (build 133), the template: Home carries only a small link into About, never the
// family photo or the who-built story; the Supporter screen carries the "Why I built" row; the photo and the story
// live on the About page, which ?topic=about opens. Step-sister copy never claims Matt lives with chronic hives.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider } from '@/components/aerd/app-shell';
import { HomePage, LearnPage } from '@/components/aerd/pages';
import { SupporterScreen } from '@/components/aerd/extras';
import { STORAGE_KEY, blankProfile } from '@/lib/aerd-store';

async function at(path: string, children: ReactNode) {
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [path] }), context: { queryClient: new QueryClient() } });
  await router.load();
  return render(<RouterContextProvider router={router}><AerdProvider>{children}</AerdProvider></RouterContextProvider>);
}

describe('HivesDaily About structure, as AERDaily 133', () => {
  beforeEach(() => { const p = blankProfile(); localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] })); });
  afterEach(() => { cleanup(); localStorage.clear(); });

  it('Home has the small About link before the supporter card, and no photo or who-built card', async () => {
    const { container } = await at('/', <HomePage />);
    const link = container.querySelector('[data-testid="home-human-line"]');
    const supporter = container.querySelector('.supporter-card');
    expect(link).not.toBeNull();
    expect(supporter).not.toBeNull();
    expect(link!.compareDocumentPosition(supporter!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(link!.textContent).toBe('Why I built HivesDaily: read my story in About');
    expect(link!.getAttribute('href')).toBe('/learn?topic=about');
    expect(container.querySelector('[data-testid="home-about"]')).toBeNull();
    expect(container.querySelector('img[src="/family-photo-about-clean.jpg"]')).toBeNull();
  });

  it('Supporter screen has the "Why I built" row into About', async () => {
    await at('/supporter', <SupporterScreen />);
    const row = screen.getByTestId('supporter-about-link');
    expect(row.textContent).toBe('Why I built HivesDaily: read my story in About');
    expect(row.getAttribute('href')).toBe('/learn?topic=about');
  });

  it('About (?topic=about) opens with the family photo and the honest story', async () => {
    const { container } = await at('/learn?topic=about', <LearnPage />);
    const photo = container.querySelector('img.about-photo');
    expect(photo).toHaveAttribute('src', '/family-photo-about-clean.jpg');
    expect(photo?.getAttribute('alt')).toMatch(/Matt.s family/);
    expect(container.textContent).toMatch(/I do not live with chronic hives, and I will not pretend to/);
    expect(container.textContent).not.toMatch(/I (have|live with) chronic hives/i);
  });
});
