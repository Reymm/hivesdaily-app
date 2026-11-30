import { useEffect } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterContextProvider } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider, useAerd } from '@/components/aerd/app-shell';
import { blankProfile, parseBackup, STORAGE_KEY } from '@/lib/aerd-store';

function OpenSettings() {
  const { open } = useAerd();
  useEffect(() => { open('settings'); }, []);
  return null;
}
function mount(settings = false) {
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }), context: { queryClient: new QueryClient() } });
  return render(<RouterContextProvider router={router}><AerdProvider>{settings ? <OpenSettings /> : null}</AerdProvider></RouterContextProvider>);
}
afterEach(() => { cleanup(); localStorage.clear(); });

describe('language choices (Canadian French)', () => {
  it('offers French during Canada setup only and resets to English for another country', () => {
    mount();
    expect(screen.queryByRole('combobox', { name: 'Reading language' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Canada' }));
    expect(screen.getByRole('combobox', { name: 'Reading language' })).toHaveValue('en-CA');
    fireEvent.change(screen.getByRole('combobox', { name: 'Reading language' }), { target: { value: 'fr-CA' } });
    expect(screen.getByRole('combobox', { name: 'Langue de lecture' })).toHaveValue('fr-CA');
    expect(document.documentElement.lang).toBe('fr-CA');
    expect(screen.getByText('Ton compagnon quotidien pour l’urticaire chronique.')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Country' }), { target: { value: 'US' } });
    expect(screen.queryByRole('combobox', { name: 'Langue de lecture' })).toBeNull();
    expect(document.documentElement.lang).toBe('en-CA');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
  it('saves the Settings choice immediately and restores it after reopening without changing records', () => {
    const profile = { ...blankProfile(), country: 'CA' as const };
    profile.moods.push({ id: 'mood', date: '2026-11-28', mood: 3, feelings: ['Worn out'], note: 'Keep my own words.' });
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: profile.id, profiles: [profile] }));
    const view = mount(true);
    fireEvent.change(screen.getByRole('combobox', { name: 'Reading language' }), { target: { value: 'fr-CA' } });
    const saved = parseBackup(localStorage.getItem(STORAGE_KEY) ?? '');
    expect(saved.profiles[0]?.readingLanguage).toBe('fr-CA');
    expect(saved.profiles[0]?.moods).toEqual(profile.moods);
    expect(saved.profiles[0]?.treatments).toEqual(profile.treatments);
    view.unmount();
    mount(true);
    expect(screen.getByRole('combobox', { name: 'Langue de lecture' })).toHaveValue('fr-CA');
    fireEvent.change(screen.getByRole('combobox', { name: 'Langue de lecture' }), { target: { value: 'en-CA' } });
    expect(parseBackup(localStorage.getItem(STORAGE_KEY) ?? '').profiles[0]?.moods).toEqual(profile.moods);
  });
  it('a Canada user reads in French with Canada facts, and the numbers stay exact', () => {
    const profile = { ...blankProfile(), country: 'CA' as const, readingLanguage: 'fr-CA' as const };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: profile.id, profiles: [profile] }));
    mount(true);
    expect(screen.getByRole('heading', { name: 'Tes réglages' })).toBeInTheDocument();
    expect(screen.getAllByText('Approuvé aux États-Unis, et approuvé par Santé Canada en juillet 2026 pour les adultes dont l’urticaire chronique reste active malgré les antihistaminiques. Une approbation n’est pas une couverture; demande à ton spécialiste s’il t’est accessible.').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Approuvé pour l’urticaire chronique ici. Demande à ton spécialiste s’il te convient et comment il est couvert.').length).toBeGreaterThan(0);
    expect(screen.getAllByText('911.').length).toBeGreaterThan(0);
    expect(screen.getAllByText('988 Suicide Crisis Helpline : appelle ou texte le 988, gratuit, 24 heures.').length).toBeGreaterThan(0);
  });
  it('reading language and country are separate: changing the country in Settings keeps French', () => {
    const profile = { ...blankProfile(), country: 'CA' as const, readingLanguage: 'fr-CA' as const };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: profile.id, profiles: [profile] }));
    mount(true);
    fireEvent.change(screen.getByRole('combobox', { name: 'Country' }), { target: { value: 'GB' } });
    const saved = parseBackup(localStorage.getItem(STORAGE_KEY) ?? '').profiles[0];
    expect(saved?.country).toBe('GB');
    expect(saved?.readingLanguage).toBe('fr-CA');
    expect(screen.getByRole('combobox', { name: 'Langue de lecture' })).toHaveValue('fr-CA');
  });
  it('the first open country picker lists exactly the six countries, then a neutral Other country card', () => {
    mount();
    const group = screen.getByRole('group', { name: 'Choose your country' });
    expect([...group.querySelectorAll('button')].map(b => b.querySelector('span:last-child')?.textContent)).toEqual(['United States', 'Canada', 'United Kingdom', 'Ireland', 'Australia', 'New Zealand', 'Other country']);
  });
});
