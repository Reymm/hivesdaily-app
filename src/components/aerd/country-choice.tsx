import { COUNTRIES, type CountryPick, type CountryPreference } from '@/lib/aerd-countries';
import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useReadingLanguage } from './reading-language';

/** First open: a two column grid of flag cards that fits one screen, plus a neutral Other country card. */
export function CountryPicker({ onChange }: { onChange: (country: CountryPick) => void }) {
  const { text } = useReadingLanguage();
  return <div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose your country" data-testid="country-grid">
    {COUNTRIES.map(country => <Button key={country.code} variant="outline" className="h-auto min-h-20 flex-col gap-1 whitespace-normal p-3 text-center leading-tight" onClick={() => onChange(country.code)}>
      <span aria-hidden="true" className="text-3xl leading-none">{country.flag}</span><span className="text-sm font-bold">{text(country.name)}</span>
    </Button>)}
    <Button variant="outline" className="col-span-2 h-auto min-h-14 gap-3 whitespace-normal p-3 text-center leading-tight" onClick={() => onChange('other')}>
      <Globe aria-hidden="true" /><span className="text-sm font-bold">{text('Other country')}</span>
    </Button>
  </div>;
}
export function CountryChoice({ value, onChange }: { value: CountryPreference; onChange: (country: CountryPick) => void }) {
  const { text } = useReadingLanguage();
  return <div className="form-field"><label htmlFor="country-choice">{text('Country')}</label>
    <select id="country-choice" aria-label="Country" className="field" value={value} onChange={event => {
      const v = event.target.value;
      if (v === 'other') { onChange('other'); return; }
      const country = COUNTRIES.find(item => item.code === v);
      if (country) onChange(country.code);
    }}>
      {value === '' && <option value="">{text('Not selected')}</option>}
      {COUNTRIES.map(country => <option key={country.code} value={country.code}>{country.flag} {text(country.name)}</option>)}
      <option value="other">{text('Other country')}</option>
    </select>
  </div>;
}
