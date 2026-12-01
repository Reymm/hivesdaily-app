import { useState } from 'react';
import { toast } from 'sonner';
import { Check, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useReadingLanguage } from './reading-language';
import { useCountry } from './country-context';
import { sendSuggestion, SUGGESTION_EMAIL_LABEL, SUGGESTION_HEADING, SUGGESTION_PROMPT, SUGGESTION_REPLY, SUGGESTION_THANKS } from '@/lib/aerd-suggestions';

/** The one suggestion form, opened from About and from Settings > Suggest an idea. Only the idea is needed. */
export function SuggestionBox({ heading = true }: { heading?: boolean }) {
  const { text: readText } = useReadingLanguage();
  const country = useCountry();
  const [text, setText] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState<null | { reply: boolean }>(null);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try { const row = await sendSuggestion({ text, email, country }); setThanks({ reply: Boolean(row.email) }); setText(''); setEmail(''); }
    catch { toast.error(readText('Your idea could not be sent. Check your connection and try again.')); }
    setBusy(false);
  }
  return <section className="surface" aria-label={readText(SUGGESTION_HEADING)} data-testid="suggestion-box">
    {heading && <h2 className="text-xl">{readText(SUGGESTION_HEADING)}</h2>}
    <form onSubmit={send} className="stack mt-3">
      <label className="block text-sm font-bold" htmlFor="suggestion-text">{readText(SUGGESTION_PROMPT)}</label>
      <textarea id="suggestion-text" className="field min-h-28" value={text} onChange={e => setText(e.target.value)} maxLength={5000} />
      <label className="block text-sm" htmlFor="suggestion-email">{readText(SUGGESTION_EMAIL_LABEL)}</label>
      <input id="suggestion-email" className="field" type="email" inputMode="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={320} />
      <Button type="submit" size="lg" disabled={busy || !text.trim()}><Send />{readText("Send")}</Button>
    </form>
    <Dialog open={Boolean(thanks)} onOpenChange={o => { if (!o) setThanks(null); }}>
      <DialogContent className="max-w-sm rounded-2xl" data-testid="suggestion-thanks">
        <DialogHeader><DialogTitle>{readText("Thank you")}</DialogTitle><DialogDescription>{readText(SUGGESTION_THANKS)}</DialogDescription></DialogHeader>
        {thanks?.reply && <p className="text-sm" data-testid="suggestion-reply">{readText(SUGGESTION_REPLY)}</p>}
        <Button onClick={() => setThanks(null)}><Check />{readText("Close")}</Button>
      </DialogContent>
    </Dialog>
  </section>;
}
