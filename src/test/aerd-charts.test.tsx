// Charts say what they show: day windows by date, entry windows as entries, report cards with their period.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider } from '@/components/aerd/app-shell';
import { TrackPage, triggerCounts } from '@/components/aerd/pages';
import { DoctorReportView } from '@/components/aerd/doctor-report';
import { STORAGE_KEY, addDays, blankProfile, today, type Check, type Profile } from '@/lib/aerd-store';
import { blankCheckValues } from '@/lib/aerd-data';

function open(node: ReactNode, p: Profile) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/track'] }), context: { queryClient: new QueryClient() } });
  return render(<RouterContextProvider router={router}><AerdProvider>{node}</AerdProvider></RouterContextProvider>);
}
afterEach(() => localStorage.removeItem(STORAGE_KEY));
// jsdom has no ResizeObserver; recharts' ResponsiveContainer needs one when there is data to draw.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

describe('honest chart labels', () => {
  it('labels the trend window in days by date, and mood as entries', () => {
    const p = blankProfile();
    p.moods = [{ id: 'm1', date: addDays(today(), -40), mood: 2, feelings: [], note: '' }, { id: 'm2', date: today(), mood: 4, feelings: [], note: '' }];
    open(<TrackPage />, p);
    expect(screen.getByRole('button', { name: 'Last 30 days' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('trend-window')).toHaveTextContent('Last 30 days by date · 0 check ins');
    fireEvent.click(screen.getByRole('button', { name: 'Flare ups & mood' }));
    expect(screen.getByTestId('mood-window')).toHaveTextContent(`Last 30 entries · ${addDays(today(), -40)} to ${today()}`);
  });
  it('counts a trigger once per day, not once per row', () => {
    const c = (id: string, date: string, triggers: string[]): Check => ({ id, date, values: blankCheckValues(), swelling: [], taken: [], pills: {}, triggers, note: '' });
    const counts = triggerCounts([c('a', today(), ['Heat', 'Heat']), c('b', today(), ['Heat']), c('c', addDays(today(), -1), ['Heat'])], addDays(today(), -6));
    expect(counts).toEqual([{ name: 'Heat', count: 2 }]);
  });
  it('puts the period on every doctor report card', () => {
    const p = blankProfile();
    open(<DoctorReportView profile={p} />, p);
    expect(screen.getByText(/^Weekly hive score.*, last 7 days$/)).toBeInTheDocument();
    for (const label of ['Check ins, last 90 days', 'Swelling days, last 90 days', 'Weekly hive scores (UAS7), last 12 weeks', 'Monthly control checks, last 12 months', 'Flare ups, last 90 days']) expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getAllByText(/^Avg .*, last 90 days$/).length).toBe(2);
  });
});
