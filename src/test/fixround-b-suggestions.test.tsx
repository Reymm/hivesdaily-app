// The in-app suggestion box: one form, two doors (About and Settings), works with no sign in, optional email.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';

const db = vi.hoisted(() => ({ rows: [] as { table: string; row: Record<string, unknown> }[], session: { user: { id: 'anon-user-1', is_anonymous: true } } as null | { user: { id: string; is_anonymous: boolean } }, signIns: 0 }));
vi.mock('@/integrations/supabase/client', () => {
  const table = (name: string) => ({ insert: async (row: Record<string, unknown>) => { db.rows.push({ table: name, row }); return { error: null }; }, select: () => ({ maybeSingle: async () => ({ data: null, error: null }) }), upsert: async () => ({ error: null }) });
  return { supabase: { from: table, auth: {
    getSession: async () => ({ data: { session: db.session } }),
    getUser: async () => ({ data: { user: db.session?.user ?? null }, error: null }),
    signInAnonymously: async () => { db.signIns++; return { error: null }; },
    signInWithOtp: async () => { db.signIns++; return { error: null }; },
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } } };
});
import { routeTree } from '@/routeTree.gen';
import { AerdProvider, useAerd } from '@/components/aerd/app-shell';
import { AboutSection } from '@/components/aerd/pages';
import { SuggestionBox } from '@/components/aerd/suggestion-box';
import { CountryProvider } from '@/components/aerd/country-context';
import { APP_VERSION } from '@/lib/aerd-suggestions';
import { STORAGE_KEY, blankProfile } from '@/lib/aerd-store';

function Open({ modal }: { modal: string }) { const { open, ready } = useAerd(); useEffect(() => { if (ready) open(modal); }, [ready]); return null; }
function mount(children: ReactNode) {
  const p = { ...blankProfile(), country: 'CA' as const };
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }), context: { queryClient: new QueryClient() } });
  return render(<RouterContextProvider router={router}><AerdProvider>{children}</AerdProvider></RouterContextProvider>);
}
const box = () => screen.getByTestId('suggestion-box');
function write(text: string, email = '') {
  fireEvent.change(within(box()).getByLabelText('What would make this app better for you?'), { target: { value: text } });
  if (email) fireEvent.change(within(box()).getByLabelText('Email (optional) — only if you would like a reply.'), { target: { value: email } });
  fireEvent.click(within(box()).getByRole('button', { name: /Send/ }));
}
beforeEach(() => { db.rows = []; db.session = { user: { id: 'anon-user-1', is_anonymous: true } }; db.signIns = 0; });
afterEach(() => localStorage.removeItem(STORAGE_KEY));

describe('suggestion box', () => {
  it('renders the heading, the prompt, the optional email and Send', () => {
    mount(<SuggestionBox />);
    expect(within(box()).getByRole('heading', { name: 'Built with the ones who live with hives.' })).toBeInTheDocument();
    expect(within(box()).getByLabelText('What would make this app better for you?')).toBeInTheDocument();
    expect(within(box()).getByLabelText('Email (optional) — only if you would like a reply.')).not.toBeRequired();
    expect(within(box()).getByRole('button', { name: /Send/ })).toBeDisabled();
  });
  it('sends from the anonymous account with no sign in asked: user id, app version, country, text, null email; thank you pop-up without the reply line', async () => {
    mount(<SuggestionBox />);
    write('  A dark mode please  ');
    const thanks = await screen.findByTestId('suggestion-thanks');
    expect(thanks).toHaveTextContent('Thank you — your idea is in. Every suggestion gets read.');
    expect(screen.queryByTestId('suggestion-reply')).toBeNull();
    expect(db.rows).toEqual([{ table: 'suggestions', row: { user_id: 'anon-user-1', app_version: APP_VERSION, country: 'CA', text: 'A dark mode please', email: null } }]);
    expect(db.signIns).toBe(0);
    fireEvent.click(within(thanks).getAllByRole('button', { name: /Close/ }).find(b => b.textContent?.includes('Close'))!);
    await waitFor(() => expect(screen.queryByTestId('suggestion-thanks')).toBeNull());
  });
  it('with an email, the row carries it and the pop-up says we will let you know', async () => {
    mount(<SuggestionBox />);
    write('Export to my clinic', ' me@example.com ');
    expect(await screen.findByTestId('suggestion-reply')).toHaveTextContent('If we build it, we will let you know.');
    expect(db.rows[0]!.row).toMatchObject({ email: 'me@example.com', text: 'Export to my clinic' });
  });
  it('works with no account at all (user id null)', async () => {
    db.session = null;
    // The form on its own (no app shell, so no automatic backup account is made in the background).
    render(<CountryProvider country="GB"><SuggestionBox /></CountryProvider>);
    write('Bigger buttons');
    await screen.findByTestId('suggestion-thanks');
    expect(db.rows[0]!.row).toMatchObject({ user_id: null, email: null, country: 'GB' });
    expect(db.signIns).toBe(0);
  });
  it('lives on the About page under the story, and Settings > Suggest an idea opens the same form', async () => {
    mount(<AboutSection />);
    expect(screen.getByTestId('suggestion-box')).toBeInTheDocument();
    localStorage.removeItem(STORAGE_KEY);
    document.body.innerHTML = '';
    mount(<Open modal="settings" />);
    fireEvent.click(await screen.findByTestId('settings-suggest'));
    expect(await screen.findByRole('heading', { name: 'Built with the ones who live with hives.' })).toBeInTheDocument();
  });
});
