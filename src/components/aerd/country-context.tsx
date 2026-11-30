import { createContext, useContext, type ReactNode } from 'react';
import type { CountryPreference } from '@/lib/aerd-countries';

const CountryContext = createContext<CountryPreference>('');
export function CountryProvider({ country, children }: { country: CountryPreference; children: ReactNode }) {
  return <CountryContext.Provider value={country}>{children}</CountryContext.Provider>;
}
export function useCountry() { return useContext(CountryContext); }