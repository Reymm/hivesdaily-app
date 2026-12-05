// The phone apps must keep the app store disclosure wording; the web screen must not.
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';

import { routeTree } from '@/routeTree.gen';

vi.mock('@/lib/aerd-reminders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/aerd-reminders')>();
  return { ...actual, isNativeApp: vi.fn(async () => true) };
});

vi.mock('@/lib/aerd-purchases', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/aerd-purchases')>();
  return {
    ...actual,
    initPurchases: vi.fn(async () => ({}) as never),
    isSupporter: vi.fn(async () => false),
    buyTier: vi.fn(async () => 'done'),
  };
});

import { SupporterScreen } from '@/components/aerd/extras';
import { buyTier } from '@/lib/aerd-purchases';

const TERMS_PAGE = '/terms';

function withRouter(children: ReactNode) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/supporter'] }),
    context: { queryClient: new QueryClient() },
  });

  return render(<RouterContextProvider router={router}>{children}</RouterContextProvider>);
}

describe('Supporter screen inside the phone apps', () => {
  it('keeps the app store disclosure wording and legal links', async () => {
    withRouter(<SupporterScreen />);

    await waitFor(() =>
      expect(
        screen.getByText(
          'Supporter is an optional monthly subscription. It renews automatically each month until you cancel. You can manage or cancel it anytime in your App Store account settings. Payment is charged to your Apple ID when you confirm the purchase. The price for the option you pick is shown before you confirm.',
        ),
      ).toBeInTheDocument(),
    );

    // The web-only wording must not appear in the phone apps.
    expect(screen.queryByText(/emailing help@hivesdaily\.com\./)).toBeNull();
    expect(screen.queryByText(/the card you pay with/)).toBeNull();

    const terms = screen.getAllByRole('link', { name: 'Terms of Use' })[0];
    expect(terms).toHaveAttribute('href', TERMS_PAGE);
    const privacy = screen.getAllByRole('link', { name: 'Privacy Policy' })[0];
    expect(privacy).toHaveAttribute('href', '/privacy');
  });
  it('buys through the store, as AERDaily does, and offers Restore purchases', async () => {
    withRouter(<SupporterScreen />);
    await waitFor(() => expect(screen.getByText(/App Store account settings/)).toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Restore purchases' })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Become a supporter' }));
    await waitFor(() => expect(buyTier).toHaveBeenCalledWith('1.99'));
    expect(screen.queryByText(/Supporter sign ups open soon/)).toBeNull();
    expect(screen.getByText('If the app helps you, you can support it for $1.99, $4.99 or $9.99 a month. Support keeps HivesDaily running and growing, and it helps build the next free app for the next group that has been overlooked.')).toBeInTheDocument();
    expect(screen.getByText('And if you share it with someone who needs it, that is support enough.')).toBeInTheDocument();
  });
});
