import { useEffect, useRef } from 'react';

const keyboardFields = 'textarea,select,input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="button"]):not([type="submit"])';

// Keep scrolling inside the dialog; scrolling the page can strand a native keyboard.
export function useDialogKeyboard(open: boolean) {
  const content = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  function revealField() {
    const scroller = body.current;
    const field = document.activeElement;
    if (!scroller || !(field instanceof HTMLElement) || !scroller.contains(field) || !field.matches(keyboardFields)) return;
    const bounds = scroller.getBoundingClientRect();
    const rect = field.getBoundingClientRect();
    if (rect.top < bounds.top + 16 || rect.bottom > bounds.bottom - 24) {
      scroller.scrollTo({ top: scroller.scrollTop + rect.top - bounds.top - Math.max(16, (bounds.height - rect.height) / 2), behavior: 'instant' });
    }
  }

  function onFocusCapture() {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(revealField, 300);
  }

  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    function resize() {
      const dialog = content.current;
      if (!dialog) return;
      dialog.style.setProperty('--dialog-viewport-height', `${viewport?.height ?? window.innerHeight}px`);
      dialog.style.setProperty('--dialog-viewport-top', `${viewport?.offsetTop ?? 0}px`);
      onFocusCapture();
    }
    resize();
    body.current?.scrollTo({ top: 0, left: 0 });
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);
    window.addEventListener('resize', resize);
    return () => {
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
      window.removeEventListener('resize', resize);
      window.clearTimeout(timer.current);
    };
  }, [open]);

  return { content, body, onFocusCapture };
}