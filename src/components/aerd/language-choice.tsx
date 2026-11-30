import { useReadingLanguage } from './reading-language';
import type { ReadingLanguage } from '@/lib/aerd-language';

export function LanguageChoice({ value, onChange }: { value: ReadingLanguage; onChange: (language: ReadingLanguage) => void }) {
  const { locale } = useReadingLanguage();
  const label = locale === 'fr-CA' ? 'Langue de lecture' : 'Reading language';
  return <div className="form-field"><label>{label}</label><select aria-label={label} className="field" value={value} onChange={event => onChange(event.target.value === 'fr-CA' ? 'fr-CA' : 'en-CA')}>
    <option value="en-CA">English</option><option value="fr-CA">Canadian French — Français canadien</option>
  </select></div>;
}