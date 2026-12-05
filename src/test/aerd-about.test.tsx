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
  "I'm Matt. In 2017 I was diagnosed with AERD. AERD is a condition where asthma, sinus problems and nasal polyps all come together, and common painkillers like aspirin can set it off. I know what it is to wait for answers, and to feel like nobody quite gets what your days are like.",
  'I built AERDaily for my own community, the people who live with AERD like I do. Then I started hearing from other groups. Different condition, same story: people managing something every day, with nothing built just for them.',
  'So I am moving group to group, building the same kind of app for each one. That is why HivesDaily exists. I do not live with chronic hives, and I will not pretend to. This app is built with the people who do, and it will keep being shaped by what they ask for.',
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

  it('carries no family photo or AERDaily-only details', () => {
    const { container } = openAbout();
    // Muse, 5 Dec: the family photo lives on About, as in AERDaily 133; the AERDaily-only details still do not.
    const photo = container.querySelector('img.about-photo');
    expect(photo).toHaveAttribute('src', '/family-photo-about-clean.jpg');
    expect(container.textContent).not.toMatch(/Kayla|electrician|My name|bronch|lung/i);
  });

  it('puts the HivesDaily lockup at the top, under the family photo and above the About text', () => {
    const { container } = openAbout();
    const order = Array.from(container.querySelectorAll('img, h2'));
    expect(order[0]).toHaveClass('about-photo');
    expect(order[1]?.tagName).toBe('IMG');
    expect(order[1]).toHaveAttribute('src', '/hivesdaily-logo-full.png');
  });

  it('lists the family of apps, with HivesDaily as this app, and closes with the support address', () => {
    const { container } = openAbout();
    expect(screen.getByRole('heading', { name: 'Part of a family of apps' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'aerdaily.com' })).toHaveAttribute('href', 'https://aerdaily.com');
    expect(screen.getByRole('link', { name: 'nerdaily.com' })).toHaveAttribute('href', 'https://nerdaily.com');
    expect(screen.getByRole('link', { name: 'ereadaily.com' })).toHaveAttribute('href', 'https://ereadaily.com');
    expect(container.textContent).toMatch(/BroncDailyComing soon/);
    expect(container.textContent).toMatch(/Nasal Polyps DailyComing soon/);
    expect(Array.from(container.querySelectorAll('li strong')).map(e => e.textContent)).toEqual(['AERDaily', 'N-ERD Daily', 'EREA Daily', 'BroncDaily', 'Nasal Polyps Daily', 'HivesDaily']);
    expect(container.textContent).toMatch(/HivesDailyThis app/);
    expect(container.textContent).toMatch(/one of a family of free apps, each built for one community/);
    expect(screen.queryByText('Questions or ideas, write any time.')).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/matt@aerdaily|help@aerdaily/);
  });
});
