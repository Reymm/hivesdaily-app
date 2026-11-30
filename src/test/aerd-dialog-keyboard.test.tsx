import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDialogKeyboard } from '@/hooks/use-dialog-keyboard';

function Popup() {
  const keyboard = useDialogKeyboard(true);
  return <div ref={keyboard.content} data-testid="popup"><div ref={keyboard.body} data-testid="scroll-body" onFocusCapture={keyboard.onFocusCapture}><textarea aria-label="Notes" /></div></div>;
}

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Tracking popup keyboard handling', () => {
  it('follows the visible viewport when a keyboard opens and restores on close', () => {
    const viewport = Object.assign(new EventTarget(), { height: 706, offsetTop: 0 });
    vi.stubGlobal('visualViewport', viewport);
    render(<Popup />);
    const popup = screen.getByTestId('popup');
    expect(popup.style.getPropertyValue('--dialog-viewport-height')).toBe('706px');
    viewport.height = 380;
    viewport.offsetTop = 20;
    act(() => { viewport.dispatchEvent(new Event('resize')); });
    expect(popup.style.getPropertyValue('--dialog-viewport-height')).toBe('380px');
    expect(popup.style.getPropertyValue('--dialog-viewport-top')).toBe('20px');
    viewport.height = 706;
    viewport.offsetTop = 0;
    act(() => { viewport.dispatchEvent(new Event('resize')); });
    expect(popup.style.getPropertyValue('--dialog-viewport-height')).toBe('706px');
  });

  it('scrolls an obscured field inside the popup instead of moving the page', () => {
    vi.useFakeTimers();
    render(<Popup />);
    const body = screen.getByTestId('scroll-body');
    const notes = screen.getByRole('textbox', { name: 'Notes' });
    vi.spyOn(body, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 100, top: 100, bottom: 320, left: 0, right: 350, width: 350, height: 220, toJSON: () => ({}) });
    vi.spyOn(notes, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 450, top: 450, bottom: 510, left: 0, right: 300, width: 300, height: 60, toJSON: () => ({}) });
    const scroll = vi.spyOn(body, 'scrollTo');
    const pageScroll = vi.spyOn(window, 'scrollTo');
    notes.focus();
    fireEvent.focus(notes);
    act(() => { vi.advanceTimersByTime(350); });
    expect(scroll).toHaveBeenLastCalledWith({ top: 270, behavior: 'instant' });
    expect(pageScroll).not.toHaveBeenCalled();
  });
});