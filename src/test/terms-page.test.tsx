// QA 2: Terms of Use is the app's own page, in one language, naming this app and its help address, and it links Apple's terms.
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { TermsPage, PUBLIC_PATHS } from '@/components/aerd/public-pages';
import { termsText, APPLE_EULA } from '@/components/aerd/terms';

const T = { title: 'Terms of use', app: 'HivesDaily', email: 'help@hivesdaily.com', apple: "Apple's standard licence terms" };

describe('Terms of use page', () => {
  it('is a public page with this app\'s own text', () => {
    expect(PUBLIC_PATHS).toContain('/terms');
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/terms'] }), context: { queryClient: new QueryClient() } });
    const { container } = render(<RouterContextProvider router={router}><TermsPage /></RouterContextProvider>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(T.title);
    expect(container).toHaveTextContent(T.app);
    expect(container).toHaveTextContent(T.email);
    expect(screen.getByRole('link', { name: T.apple })).toHaveAttribute('href', APPLE_EULA);
    expect(container.innerHTML).not.toMatch(/\bRey\b/);
  });
  it('every language says the same sections', () => {
    const a = { app: 'X', condition: 'Y', maker: 'Z', email: 'h@x.com' };
    const sizes = (['en', 'fr', 'fr-vous', 'de', 'es'] as const).map(l => termsText(l, a).sections.length);
    expect(new Set(sizes).size).toBe(1);
  });
});
