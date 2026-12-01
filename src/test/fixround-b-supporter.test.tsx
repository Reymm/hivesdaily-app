// M12: an Android phone reads Google Play subscription terms, an iPhone reads Apple's.
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';

const platform = vi.hoisted(() => ({ name: 'android' }));
vi.mock('@/lib/aerd-reminders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/aerd-reminders')>();
  return { ...actual, isNativeApp: vi.fn(async () => true), nativePlatform: vi.fn(async () => platform.name) };
});
import { APPLE_EULA, GOOGLE_PLAY_TERMS, SupporterScreen } from '@/components/aerd/extras';

function show() {
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/supporter'] }), context: { queryClient: new QueryClient() } });
  return render(<RouterContextProvider router={router}><SupporterScreen /></RouterContextProvider>);
}

describe('platform correct subscription terms (M12)', () => {
  it('Android: Google Play wording and terms, never Apple', async () => {
    platform.name = 'android';
    show();
    await waitFor(() => expect(screen.getByTestId('store-terms')).toHaveTextContent('Google Play, under Payments and subscriptions'));
    expect(screen.getByTestId('store-terms')).not.toHaveTextContent(/Apple|App Store/);
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', GOOGLE_PLAY_TERMS);
  });
  it('iPhone: Apple wording and the standard EULA', async () => {
    platform.name = 'ios';
    show();
    await waitFor(() => expect(screen.getByTestId('store-terms')).toHaveTextContent('Apple ID'));
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', APPLE_EULA);
  });
});
