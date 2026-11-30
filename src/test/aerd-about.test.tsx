// The HivesDaily About draft (clone pack Part 4.10): guard the words, the lockup at the top, and the family of apps section.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';

import { routeTree } from '@/routeTree.gen';
import { AerdProvider } from '@/components/aerd/app-shell';
import { STORAGE_KEY, blankProfile } from '@/lib/aerd-store';
import { LearnPage } from '@/components/aerd/pages';

const ABOUT_TEXT = [
  'HivesDaily is a daily companion for people living with chronic hives (chronic spontaneous urticaria). Log your hives, itch and swelling in under a minute, see your weekly hive score, and keep your treatments together. See your patterns.',
  'Built with the chronic hives community. HivesDaily is part of the Helping Groups family of apps, and it was built by listening to people who live with chronic hives every day. Every suggestion gets read. Good days and bad days are both normal here, and it is okay to not be okay.',
  'HivesDaily is always free.',
];

const SUPPORTER_NOTE =
  'HivesDaily is funded through Helping Groups, and it will keep being built either way. If you share it with someone who needs it, that is support enough.';

function withRouter(children: ReactNode) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/learn'] }),
    context: { queryClient: new QueryClient() },
  });

  return render(<RouterContextProvider router={router}>{children}</RouterContextProvider>);
}

function openAbout() {
  // A stored profile keeps the first-run setup dialog from covering the page.
  const p = blankProfile();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));

  const view = withRouter(
    <AerdProvider>
      <LearnPage />
    </AerdProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'About' }));
  return view;
}

function paragraphText(container: HTMLElement) {
  return Array.from(container.querySelectorAll('p')).map((p) => p.textContent?.replace(/\s+/g, ' ').trim());
}

afterEach(() => localStorage.removeItem(STORAGE_KEY));

describe('About page', () => {
  it('shows the owner’s About text word for word', () => {
    const { container } = openAbout();
    const paragraphs = paragraphText(container);

    for (const line of ABOUT_TEXT) expect(paragraphs).toContain(line);
    expect(paragraphs).toContain(SUPPORTER_NOTE);
  });

  it('carries no personal names, founder story or family photo', () => {
    const { container } = openAbout();
    expect(container.querySelector('img.about-photo')).toBeNull();
    expect(container.innerHTML).not.toContain('family-photo');
    expect(container.textContent).not.toMatch(/diagnosed with|Kayla|electrician|Matt|My name|bronch|lung/i);
  });

  it('puts the HivesDaily lockup at the top, above the About text', () => {
    const { container } = openAbout();
    const order = Array.from(container.querySelectorAll('img, h2'));
    expect(order[0]?.tagName).toBe('IMG');
    expect(order[0]).toHaveAttribute('src', '/hivesdaily-logo-full.png');
  });

  it('lists the family of apps, with HivesDaily as this app, and closes with the support address', () => {
    const { container } = openAbout();
    expect(screen.getByRole('heading', { name: 'Part of a family of apps' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'aerdaily.com' })).toHaveAttribute('href', 'https://aerdaily.com');
    expect(screen.getByRole('link', { name: 'nerdaily.com' })).toHaveAttribute('href', 'https://nerdaily.com');
    expect(screen.getByRole('link', { name: 'ereadaily.com' })).toHaveAttribute('href', 'https://ereadaily.com');
    expect(container.textContent).toMatch(/BroncDailyComing soon/);
    expect(container.textContent).toMatch(/Nasal Polyps DailyComing soon/);
    expect(Array.from(container.querySelectorAll('li strong')).map(e => e.textContent)).toEqual(['AERDaily', 'N ERD', 'EREA', 'BroncDaily', 'Nasal Polyps Daily', 'HivesDaily']);
    expect(container.textContent).toMatch(/HivesDailyThis app/);
    expect(screen.getByText('Questions or ideas, write any time.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'help@hivesdaily.com' })).toHaveAttribute('href', 'mailto:help@hivesdaily.com');
    expect(container.textContent).not.toMatch(/matt@aerdaily|help@aerdaily/);
  });
});
