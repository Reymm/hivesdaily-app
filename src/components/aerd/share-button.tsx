import { useReadingLanguage } from './reading-language';
import { Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { shareApp } from '@/lib/aerd-share';

export function ShareButton({ className = '' }: { className?: string }) {const {text:readText,locale,template,number}=useReadingLanguage();
  return <Button type="button" variant="outline" size="lg" className={`w-full rounded-xl ${className}`} onClick={() => { void shareApp(); }}><Share2 />{readText("Share BroncDaily")}</Button>;
}
export function ShareIconButton() {const {text:readText,locale,template,number}=useReadingLanguage();
  return <Button variant="ghost" size="icon" title={readText("Share BroncDaily")} aria-label={readText("Share BroncDaily")} onClick={() => { void shareApp(); }}><Share2 /></Button>;
}
