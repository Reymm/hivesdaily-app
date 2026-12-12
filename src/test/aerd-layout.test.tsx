// Layout standard: pills wrap (never a sideways strip), the country picker is a two column grid with a
// neutral Other country card, and Reminder settings sits at the top of Settings.
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, fireEvent, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider, useAerd } from '@/components/aerd/app-shell';
import { CountryProvider } from '@/components/aerd/country-context';
import { CrisisNote } from '@/components/aerd/extras';
import { TopicNavigation } from '@/components/aerd/topic-navigation';
import { COUNTRIES } from '@/lib/aerd-countries';
import { STORAGE_KEY, blankProfile } from '@/lib/aerd-store';

function app(children: ReactNode) {
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }), context: { queryClient: new QueryClient() } });
  return render(<RouterContextProvider router={router}><AerdProvider>{children}</AerdProvider></RouterContextProvider>);
}
afterEach(() => localStorage.removeItem(STORAGE_KEY));

describe('layout', () => {
  it('no pill row scrolls sideways', () => {
    const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
    const tabRow = css.match(/\.tab-row \{[^}]*\}/)![0];
    expect(tabRow).toContain('flex-wrap:wrap');
    expect(tabRow).not.toMatch(/overflow-x|nowrap/);
    render(<TopicNavigation topics={['Start here', 'Myth vs fact', 'Treatments', 'Low mood', 'Community', 'Find a Doctor', 'About']} value="Start here" onChange={() => {}} />);
    expect(screen.queryByRole('button', { name: /Scroll topics/ })).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(7);
  });
  it('first open shows a two column grid of the six flag cards plus a neutral Other country card, and one tap opens the check-in', () => {
    app(null);
    const grid = screen.getByTestId('country-grid');
    expect(grid.className).toContain('grid-cols-2');
    const cards = within(grid).getAllByRole('button');
    expect(cards.map(c => c.textContent?.replace(/\p{Regional_Indicator}|🌐/gu, ''))).toEqual([...COUNTRIES.map(c => c.name).sort((a, b) => a.localeCompare(b)), 'Other country']);
    fireEvent.click(within(grid).getByRole('button', { name: 'Other country' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Your daily check-in');
  });
  it('Other country shows no country emergency or crisis numbers', () => {
    const { container } = render(<CountryProvider country="other"><CrisisNote /></CountryProvider>);
    expect(container.textContent).toMatch(/local emergency number/);
    expect(container.textContent).not.toMatch(/\d/);
  });
  it('Reminder settings is the first thing in Settings', () => {
    const p = blankProfile();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
    function OpenSettings() { const { open } = useAerd(); return <button onClick={() => open('settings')}>open settings</button>; }
    app(<OpenSettings />);
    fireEvent.click(screen.getByText('open settings'));
    const body = screen.getByRole('dialog').querySelector('.modal-body .stack')!;
    expect(body.firstElementChild).toHaveTextContent('Reminder settings');
  });
});

import { MedsPage } from '@/components/aerd/pages';
import { SafetyBanner } from '@/components/aerd/app-shell';
import { today, addDays, type Treatment } from '@/lib/aerd-store';

describe('HivesDaily leftover layout pass', () => {
  const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
  const px = (rule: RegExp) => Number(css.match(rule)![1]);
  it('treatment card runs name and next due, reminder, full width Log, About, then edit and Delete last', () => {
    const shot: Treatment = { id: 'x1', name: 'Xolair (omalizumab)', kind: 'Injection', days: 28, next: addDays(today(), 3), dose: '300 mg', reminder: false, time: '09:00', started: '', notes: [], history: [] };
    const p = { ...blankProfile(), treatments: [shot] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
    app(<MedsPage />);
    const card = screen.getByTestId('treatment-card');
    const order = ['card-heading', 'reminder-status', 'card-log', 'card-about', 'card-edit'].map(id => within(card).getByTestId(id));
    for (let i = 1; i < order.length; i++) expect(order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(card).getByTestId('card-heading').querySelector('h2 + p.font-bold')).toHaveTextContent(/^Next due: /);
    expect(within(card).getByTestId('card-log').className).toContain('w-full');
    const edit = within(card).getByTestId('card-edit');
    expect(edit).toBe(card.lastElementChild);
    expect(within(edit).getByRole('button', { name: /Delete this treatment/ })).toBeInTheDocument();
  });
  it('sets a 44px floor for controls on the main screens and in dialogs', () => {
    expect(css).toMatch(/:is\(main, \.modal-body, \.app-header\) :is\(button, select, summary, \[role="radio"\]\):not\(\[role="switch"\]\) \{ min-height:44px; \}/);
    expect(css).toMatch(/label:has\(> button\[role="switch"\]\)[^{]*\{ min-height:44px; \}/);
    expect(px(/\.tab-row > button \{[^}]*min-height:(\d+)px/)).toBeGreaterThanOrEqual(44);
    const button = readFileSync(join(process.cwd(), 'src/components/ui/button.tsx'), 'utf8');
    expect(button).toContain('default: "min-h-11'); expect(button).toContain('sm: "min-h-11'); expect(button).toContain('icon: "size-11');
  });
  it('keeps fine print in range: disclaimer 12 to 14px, source 11 to 13px, other fine print 12 to 13px', () => {
    const d = px(/\.disclaimer \{[^}]*font-size:(\d+)px/); expect(d).toBeGreaterThanOrEqual(12); expect(d).toBeLessThanOrEqual(14);
    const s = px(/\.source \{[^}]*font-size:(\d+)px/); expect(s).toBeGreaterThanOrEqual(11); expect(s).toBeLessThanOrEqual(13);
    const f = px(/\.fine-print \{[^}]*font-size:(\d+)px/); expect(f).toBeGreaterThanOrEqual(12); expect(f).toBeLessThanOrEqual(13);
  });
  it('Other country shows no emergency numbers in the safety banner either', () => {
    const { container } = render(<CountryProvider country="other"><SafetyBanner /></CountryProvider>);
    expect(container.textContent).not.toMatch(/\b(911|999|112|000|111|988)\b/);
  });
});
