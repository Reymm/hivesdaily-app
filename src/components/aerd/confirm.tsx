/**
 * In-app "are you sure?" for destructive steps (delete my account, replace a backup, delete an entry).
 * The browser's window.confirm is silently blocked in some places (framed previews, a browser told to
 * stop showing dialogs, automated browsers), which made Delete my account look dead. This one always shows.
 * Mounted once in the app shell (the single modal host); callers pass text already in the screen's language.
 */
import { useEffect, useState } from 'react';
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogOverlay, AlertDialogPortal, AlertDialogTitle } from '@/components/ui/alert-dialog';

type Ask = { message: string; yes: string; no: string; title?: string; danger?: boolean; done: (ok: boolean) => void };
let show: ((a: Ask) => void) | null = null;

/** Resolves true only when the person taps the yes button. */
export function askConfirm(message: string, opts: { yes: string; no: string; title?: string; danger?: boolean }): Promise<boolean> {
  return new Promise(done => {
    if (!show) { done(typeof window !== 'undefined' && window.confirm(message)); return; }
    show({ message, ...opts, done });
  });
}

export function ConfirmHost() {
  const [ask, setAsk] = useState<Ask | null>(null);
  useEffect(() => { show = setAsk; return () => { if (show === setAsk) show = null; }; }, []);
  const answer = (ok: boolean) => { const a = ask; setAsk(null); a?.done(ok); };
  return <AlertDialog open={!!ask} onOpenChange={o => { if (!o && ask) answer(false); }}>
    {/* Above the app's own sheet (Settings is itself a dialog), so the question is never hidden behind it. */}
    <AlertDialogPortal><AlertDialogOverlay className="z-[100]"/><AlertDialogPrimitive.Content data-testid="confirm-dialog" className="fixed left-1/2 top-1/2 z-[101] grid w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border bg-background p-6 shadow-lg">
      <AlertDialogHeader>
        {ask?.title ? <AlertDialogTitle>{ask.title}</AlertDialogTitle> : <AlertDialogTitle className="sr-only">{ask?.yes}</AlertDialogTitle>}
        <AlertDialogDescription className="text-foreground">{ask?.message}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter className="gap-2">
        <AlertDialogCancel onClick={() => answer(false)}>{ask?.no}</AlertDialogCancel>
        <AlertDialogAction className={ask?.danger ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : undefined} onClick={() => answer(true)}>{ask?.yes}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogPrimitive.Content></AlertDialogPortal>
  </AlertDialog>;
}
