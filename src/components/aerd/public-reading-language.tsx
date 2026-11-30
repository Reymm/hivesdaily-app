import { useEffect, useState, type ReactNode } from 'react';
import { parseBackup, STORAGE_KEY } from '@/lib/aerd-store';
import type { ReadingLanguage } from '@/lib/aerd-language';
import { ReadingLanguageProvider } from './reading-language';
import { CountryProvider } from './country-context';
import type { CountryPreference } from '@/lib/aerd-countries';

/** Public pages read the same profile preference without starting setup or backup. */
export function PublicReadingLanguage({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<ReadingLanguage>('en-CA');
  const [country, setCountry] = useState<CountryPreference>('');
  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const store = parseBackup(raw);
        setLanguage(store.profiles.find(profile => profile.id === store.active)?.readingLanguage ?? 'en-CA');
        setCountry(store.profiles.find(profile => profile.id === store.active)?.country ?? '');
      } catch { /* Invalid backups are handled by the existing Settings flow. */ }
    };
    read();
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, []);
  return <CountryProvider country={country}><ReadingLanguageProvider language={language}>{children}</ReadingLanguageProvider></CountryProvider>;
}