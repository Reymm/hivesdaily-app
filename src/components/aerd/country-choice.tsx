import { COUNTRIES, type CountryPick, type CountryPreference } from '@/lib/aerd-countries';
import { Button } from '@/components/ui/button';
import { useReadingLanguage } from './reading-language';

/** First open: a two column grid of flag cards that fits one screen, plus a neutral Other country card. */
export function CountryPicker({ onChange }: { onChange: (country: CountryPick) => void }) {
  const { text } = useReadingLanguage();
  const list = [...[...COUNTRIES].sort((a, b) => String(text(a.name)).localeCompare(String(text(b.name)))).map(c => ({ code: c.code as CountryPick, flag: c.flag, name: c.name })), { code: 'other' as CountryPick, flag: '🌐', name: 'Other country' }];
  return <div className="country-grid grid grid-cols-2 gap-2" role="group" aria-label="Choose your country" data-testid="country-grid">
    {list.map((country, i) => <Button key={country.code} variant="outline" data-testid={`country-${country.code}`} className={`h-auto min-h-[4.5rem] flex-col justify-center gap-1 whitespace-normal px-2 py-2 text-center text-sm leading-tight${i === list.length - 1 && list.length % 2 ? ' col-span-2' : ''}`} onClick={() => onChange(country.code)}>
      <span aria-hidden="true" className="text-3xl leading-none">{country.flag}</span><span>{text(country.name)}</span>
    </Button>)}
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
