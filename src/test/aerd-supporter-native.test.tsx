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

const STD_EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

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
    expect(screen.queryByText(/emailing help@broncdaily\.com\./)).toBeNull();
    expect(screen.queryByText(/the card you pay with/)).toBeNull();

    const terms = screen.getAllByRole('link', { name: 'Terms of Use' })[0];
    expect(terms).toHaveAttribute('href', STD_EULA);
    const privacy = screen.getAllByRole('link', { name: 'Privacy Policy' })[0];
    expect(privacy).toHaveAttribute('href', '/privacy');
  });
  it('never opens a purchase sheet in v1, shows the opens soon line, and has no Restore button', async () => {
    withRouter(<SupporterScreen />);
    await waitFor(() => expect(screen.getByText(/App Store account settings/)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Become a supporter' }));
    expect(screen.getByRole('status')).toHaveTextContent('Supporter sign ups open soon. Every feature in BroncDaily is free either way.');
    expect(buyTier).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Restore purchases' })).toBeNull();
    expect(screen.getByText('And if you share it with someone who needs it, that is support enough.')).toBeInTheDocument();
  });
});
