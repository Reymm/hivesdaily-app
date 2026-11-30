import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';

import { routeTree } from '@/routeTree.gen';
import { AerdProvider } from '@/components/aerd/app-shell';
import { STORAGE_KEY, blankProfile } from '@/lib/aerd-store';
import { SupportPage } from '@/components/aerd/public-pages';
import { HomePage } from '@/components/aerd/pages';
import { SupporterScreen } from '@/components/aerd/extras';

const STD_EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

// These screens link to the app's own privacy route, so they need a router in context.
function withRouter(children: ReactNode) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/supporter'] }),
    context: { queryClient: new QueryClient() },
  });

  return render(<RouterContextProvider router={router}>{children}</RouterContextProvider>);
}

function expectLegalLinks() {
  const terms = screen.getAllByRole('link', { name: 'Terms of Use' })[0];
  expect(terms).toHaveAttribute('href', STD_EULA);
  expect(terms).toHaveAttribute('target', '_blank');

  const privacy = screen.getAllByRole('link', { name: 'Privacy Policy' })[0];
  expect(privacy).toHaveAttribute('href', '/privacy');
}

describe('HivesDaily Supporter screen', () => {
  it('shows the HivesDaily supporter wording word for word', () => {
    withRouter(<SupporterScreen />);
    expect(screen.getByRole('heading', { name: 'HivesDaily Supporter' })).toBeInTheDocument();
    for (const line of [
      'HivesDaily is free, and it will stay free. It was built with the chronic hives community, for people who live with itch, hives and swelling every day and had no daily app of their own.',
      'If the app helps you, you will be able to support it for $1.99, $4.99 or $9.99 a month. Support keeps HivesDaily running and growing, and it helps build the next free app for the next group that has been overlooked.',
      'And if you never pay a cent, nothing changes. The app is yours either way.',
    ]) expect(screen.getByText(line)).toBeInTheDocument();
    expect(screen.getByText('Thank you.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Matt/);
    expect(screen.getByRole('button', { name: 'Become a supporter' })).toBeInTheDocument();
  });

  const SHARE_LINE = 'And if you share it with someone who needs it, that is support enough.';
  it('shows the owner’s share line word for word on the supporter screen', () => {
    withRouter(<SupporterScreen />);
    expect(screen.getByText(SHARE_LINE)).toBeInTheDocument();
  });

  it('shows the three tiers and gives the opens soon line instead of a purchase', () => {
    const { container } = withRouter(<SupporterScreen />);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect([...container.querySelectorAll('[data-product-id]')].map(e => e.getAttribute('data-product-id'))).toEqual(['com.hivesdaily.app.supporter.monthly', 'com.hivesdaily.app.supporter.tier499', 'com.hivesdaily.app.supporter.tier999']);
    fireEvent.click(screen.getByRole('button', { name: 'Become a supporter' }));
    expect(screen.getByRole('status')).toHaveTextContent('Supporter sign ups open soon. Every feature in HivesDaily is free either way.');
  });

  it('takes no payment and names no checkout', () => {
    const { container } = withRouter(<SupporterScreen />);
    expect(container.querySelector('input[autocomplete^="cc-"]')).toBeNull();
    expect(container.querySelector('input[type=email]')).toBeNull();
    expect(container.textContent).not.toMatch(/checkout|card number|apple pay|stripe|paddle/i);
  });

  it('shows the web subscription small print with the placeholder address and legal links', () => {
    withRouter(<SupporterScreen />);
    expect(screen.getByText('Supporter is an optional monthly subscription. It renews automatically each month until you cancel. Payment is charged to the card you pay with. You can cancel anytime by emailing help@hivesdaily.com.')).toBeInTheDocument();
    expect(screen.queryByText(/App Store account settings/)).toBeNull();
    expectLegalLinks();
  });
});

describe('Supporter mentions elsewhere in the app', () => {
  it('shows the owner’s share line word for word on the /support page, with no payment link', () => {
    const { container } = withRouter(<SupportPage />);
    expect(screen.getByText('And if you share it with someone who needs it, that is support enough.')).toBeInTheDocument();
    expect(container.innerHTML).not.toMatch(/stripe/i);
  });

  it('the Home supporter card says sign ups open soon', () => {
    const p = blankProfile();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
    withRouter(<AerdProvider><HomePage /></AerdProvider>);
    expect(screen.getByText(/Supporter sign ups open soon\./)).toBeInTheDocument();
    localStorage.removeItem(STORAGE_KEY);
  });
});

import { WEB_SUPPORT_LINKS, SUPPORTER_OPEN } from '@/components/aerd/extras';
import { RC_KEYS } from '@/lib/aerd-purchases';
describe('v1 supporter gate', () => {
  it('uses HivesDaily RevenueCat keys only, no payment links, and sign ups closed', () => {
    expect(SUPPORTER_OPEN).toBe(false);
    expect(Object.values(WEB_SUPPORT_LINKS).every(v => v === '')).toBe(true);
    expect(RC_KEYS).toEqual({ ios: 'appl_qCaUMnbBQCZrRzHcHCmWStuJrod', android: 'goog_asWLVANkqcvkNKgTBNqZafPXCaG' });
  });
});
