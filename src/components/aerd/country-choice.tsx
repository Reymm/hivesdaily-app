import { COUNTRIES, type CountryCode, type CountryPreference } from '@/lib/aerd-countries';
import { Button } from '@/components/ui/button';
import { useReadingLanguage } from './reading-language';

export function CountryPicker({ onChange }: { onChange: (country: CountryCode) => void }) {
  const { text } = useReadingLanguage();
  return <div className="grid gap-2" role="group" aria-label="Choose your country">
    {COUNTRIES.map(country => <Button key={country.code} variant="outline" className="h-auto min-h-14 justify-start gap-4 whitespace-normal text-left" onClick={() => onChange(country.code)}>
      <span aria-hidden="true" className="text-2xl">{country.flag}</span><span>{text(country.name)}</span>
    </Button>)}
  </div>;
}
export function CountryChoice({ value, onChange }: { value: CountryPreference; onChange: (country: CountryCode) => void }) {
  const { text } = useReadingLanguage();
  return <div className="form-field"><label htmlFor="country-choice">{text('Country')}</label>
    <select id="country-choice" aria-label="Country" className="field" value={value} onChange={event => {
      const country = COUNTRIES.find(item => item.code === event.target.value);
      if (country) onChange(country.code);
    }}>
      <option value="">{text('Not selected')}</option>{value === 'other' && <option value="other">{text('Other')}</option>}
      {COUNTRIES.map(country => <option key={country.code} value={country.code}>{country.flag} {text(country.name)}</option>)}
    </select>
  </div>;
}