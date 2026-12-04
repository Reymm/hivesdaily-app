import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { formatNumber, setAppLanguage, translate, translateTemplate, type ReadingLanguage } from '@/lib/aerd-language';
import { countryText } from '@/lib/aerd-countries';
import { useCountry } from './country-context';

const ReadingContext = createContext<ReadingLanguage>('en-CA');

export function ReadingLanguageProvider({ language, children }: { language: ReadingLanguage; children: ReactNode }) {
  useEffect(() => { document.documentElement.lang = language; setAppLanguage(language); }, [language]);
  return <ReadingContext.Provider value={language}>{children}</ReadingContext.Provider>;
}

/** Translate only rendered primitives, never elements, form values or stored records. */
export function useReadingLanguage() {
  const locale = useContext(ReadingContext);
  const country = useCountry();
  return useMemo(() => ({
    locale,
    text: <T,>(value: T): T | string => typeof value === 'string' ? countryText(translate(value, locale), country) : typeof value === 'number' && locale === 'fr-CA' ? formatNumber(value, locale) : value,
    template: (parts: readonly string[], values: readonly unknown[]) => translateTemplate(parts, values, locale),
    number: (value: number, options?: Intl.NumberFormatOptions) => formatNumber(value, locale, options),
  }), [locale, country]);
}