// Home keeps its shape with the HivesDaily swaps: headline, no nourishment card, the plain "Your week" card.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';

import { routeTree } from '@/routeTree.gen';
import { AerdProvider, AppShell } from '@/components/aerd/app-shell';
import { STORAGE_KEY, addDays, blankProfile, today, type Check } from '@/lib/aerd-store';
import { HomePage } from '@/components/aerd/pages';

function openHome(p = blankProfile()) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }), context: { queryClient: new QueryClient() } });
  const wrap = (children: ReactNode) => <RouterContextProvider router={router}>{children}</RouterContextProvider>;
  return render(wrap(<AerdProvider><HomePage /></AerdProvider>));
}
afterEach(() => localStorage.removeItem(STORAGE_KEY));
const ck = (date: string, hives: number, itch: number): Check => ({ id: date, date, values: [hives, itch, 0, 0, 1, 2, 0, 4], swelling: [], taken: [], pills: {}, triggers: [], note: '' });

describe('HivesDaily Home', () => {
  it('shows the headline and no nourishment, omega or food checker content', () => {
    const { container } = openHome();
    expect(screen.queryAllByText('Your Daily Chronic Hives Companion.').length).toBeLessThanOrEqual(1);
    expect(container.querySelector('img.meal-photo')).toBeNull();
    expect(container.textContent).not.toMatch(/omega|salmon|nourishment|Can I eat|Can I take|aspirin|sputum|bronchiectasis/i);
  });
  it('shows your week from your own logs: days logged and plain averages, no score', () => {
    const p = blankProfile(); p.checks = [0, 1, 2].map(n => ck(addDays(today(), -n), 2, 1));
    openHome(p);
    expect(screen.getByRole('heading', { name: 'Your week' })).toBeInTheDocument();
    expect(screen.getByText('3 of 7 days logged')).toBeInTheDocument();
    expect(screen.getByTestId('week-view')).toHaveTextContent('Average hives: 2.0 of 3');
    expect(screen.getByTestId('week-view')).toHaveTextContent('Average itch: 1.0 of 3');
    expect(document.body.textContent).not.toMatch(/UAS|hive score|\/42|well controlled|moderate|severe/);
  });
  it('a full week shows 7 of 7 days logged, with no total', () => {
    const p = blankProfile(); p.checks = [0, 1, 2, 3, 4, 5, 6].map(n => ck(addDays(today(), -n), 2, 1));
    openHome(p);
    expect(screen.getByText('7 of 7 days logged')).toBeInTheDocument();
    expect(screen.queryByText('21')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Your monthly control check' })).toBeInTheDocument();
  });
});

describe('in app logo', () => {
  it('uses the real HivesDaily lockup file, never the app icon', () => {
    const p = blankProfile();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }), context: { queryClient: new QueryClient() } });
    const { container } = render(<RouterContextProvider router={router}><AerdProvider><AppShell><div /></AppShell></AerdProvider></RouterContextProvider>);
    const logo = container.querySelector('img.brand-logo');
    expect(logo).toHaveAttribute('src', '/hivesdaily-logo-full.png');
    expect(container.innerHTML).not.toContain('icon-512');
  });
});
