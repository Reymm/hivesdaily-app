// Matt's settled home order (AERDaily): the About / who-built-this section, with his family photo, sits ABOVE the
// supporter section. Step-sister copy: built with the community, never claiming Matt lives with chronic hives.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider } from '@/components/aerd/app-shell';
import { HomePage } from '@/components/aerd/pages';
import { STORAGE_KEY, blankProfile } from '@/lib/aerd-store';


void vi;

describe('HivesDaily home: About above supporter, with the family photo', () => {
  beforeEach(() => { const p = blankProfile(); localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] })); });
  afterEach(() => { cleanup(); localStorage.clear(); });

  it('puts the About card with the photo before the supporter card', () => {
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }), context: { queryClient: new QueryClient() } });
    const { container } = render(<RouterContextProvider router={router}><AerdProvider><HomePage /></AerdProvider></RouterContextProvider>);
    const about = container.querySelector('[data-testid="home-about"]');
    const supporter = container.querySelector('.supporter-card');
    expect(about).not.toBeNull();
    expect(supporter).not.toBeNull();
    expect(about!.compareDocumentPosition(supporter!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const photo = about!.querySelector('img.home-about-photo');
    expect(photo).toHaveAttribute('src', '/family-photo-about-clean.jpg');
    expect(photo?.getAttribute('alt')).toMatch(/Matt.s family/);
    expect(about!.textContent).toMatch(/Matt/);
    expect(about!.textContent).not.toMatch(/I (have|live with) chronic hives/i);
  });
});
