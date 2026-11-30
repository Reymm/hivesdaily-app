// Home keeps its shape with the HivesDaily swaps: headline, no nourishment card, flare up slot.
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
const ck = (date: string, w: number[], clearance = 0): Check => ({ id: date, date, values: [...w, 0, clearance, 0, 2, 0], pills: {}, triggers: [], note: '' });

describe('HivesDaily Home', () => {
  it('shows the headline and no nourishment, omega or food checker content', () => {
    const { container } = openHome();
    expect(screen.getByText('Your Daily Chronic Hives Companion.')).toBeInTheDocument();
    expect(container.querySelector('img.meal-photo')).toBeNull();
    expect(container.textContent).not.toMatch(/omega|salmon|nourishment|Can I eat|Can I take|NSAID|aspirin/i);
  });
  it('shows the quiet lungs today card when no flare up is flagged', () => {
    const p = blankProfile(); p.checks = [ck(today(), [1, 4, 1, 1, 1], 2)];
    openHome(p);
    expect(screen.getByRole('heading', { name: 'Your lungs today' })).toBeInTheDocument();
    expect(screen.getByText(/Last sputum colour: Green\. Clearance: done\./)).toBeInTheDocument();
    expect(screen.getByText('A flare up usually builds over two days. Your daily check in is what spots it.')).toBeInTheDocument();
  });
  it('shows the flare up card word for word with the country emergency number when the watch flags', () => {
    const p = { ...blankProfile(), country: 'GB' as const };
    p.checks = [...[6, 5, 4, 3].map(n => ck(addDays(today(), -n), [1, 1, 1, 1, 1])), ck(addDays(today(), -1), [3, 4, 3, 1, 1]), ck(today(), [3, 4, 3, 1, 1])];
    openHome(p);
    expect(screen.getByRole('heading', { name: 'Possible flare up' })).toBeInTheDocument();
    expect(screen.getByText('Three or more of your symptoms have been worse for two days. That pattern can mean a chest infection starting. Follow your personal action plan, and contact your care team if you do not have one or you are getting worse.')).toBeInTheDocument();
    expect(screen.getByText(/Coughing up blood, severe breathlessness, or chest pain needs urgent care today\..*Emergency: 999\./)).toBeInTheDocument();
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
