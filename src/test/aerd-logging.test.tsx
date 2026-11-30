// Logging correctness: the card's own Log button, the next date shown equals the next date saved, and corrections.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider } from '@/components/aerd/app-shell';
import { MedsPage } from '@/components/aerd/pages';
import { STORAGE_KEY, addDays, blankProfile, deleteEntry, deleteTreatment, redateDose, today, type Store, type Treatment } from '@/lib/aerd-store';
import { dueList, logDose, nextDue } from '@/lib/aerd-treatments';

const tr = (o: Partial<Treatment>): Treatment => ({ id: o.name ?? 'x', name: 'X', kind: 'Pill', days: 1, next: today(), dose: '', reminder: false, time: '09:00', started: '', notes: [], history: [], ...o });
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!) as Store;
function openMeds(treatments: Treatment[]) {
  const p = { ...blankProfile(), treatments };
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/meds'] }), context: { queryClient: new QueryClient() } });
  const wrap = (children: ReactNode) => <RouterContextProvider router={router}>{children}</RouterContextProvider>;
  return render(wrap(<AerdProvider><MedsPage /></AerdProvider>));
}
afterEach(() => localStorage.removeItem(STORAGE_KEY));

describe('schedule after a log', () => {
  it('moves an interval treatment to the slot after the logged date', () => {
    const t = tr({ days: 2, next: '2026-11-30' });
    expect(logDose(t, '2026-11-30', 'l').next).toBe('2026-12-02');
    expect(logDose(t, '2026-11-29', 'l').next).toBe('2026-11-30');
    expect(logDose(t, '2026-11-30', 'l', '2026-12-05').next).toBe('2026-12-05');
  });
  it('a daily treatment logged today is next due tomorrow on Home', () => {
    const t = logDose(tr({ name: 'Daily' }), today(), 'l');
    expect(nextDue(t)).toBe(addDays(today(), 1));
    expect(dueList([t])[0]).toMatchObject({ date: addDays(today(), 1), due: false });
  });
  it('deletes and corrects logs, and deletes a treatment, without touching anything else', () => {
    const p = { ...blankProfile(), treatments: [tr({ name: 'A', history: [{ id: 'd1', date: '2026-11-01', site: '', effects: [] }] }), tr({ name: 'B' })] };
    expect(redateDose(p, 'd1', '2026-11-02').treatments[0]!.history[0]!.date).toBe('2026-11-02');
    expect(deleteEntry(p, 'dose', 'd1').treatments[0]!.history).toEqual([]);
    expect(deleteTreatment(p, 'A').treatments.map(t => t.id)).toEqual(['B']);
    const withControl = { ...p, controls: [{ id: 'c1', date: '2026-11-01', answers: [4, 4, 4, 4] }] } as typeof p;
    expect(deleteEntry(withControl, 'control', 'c1').controls).toEqual([]);
  });
  it('does not log the same date twice (check in and dose form share logDose)', () => {
    const t = logDose(tr({ name: 'Once' }), '2026-11-30', 'a');
    expect(logDose(t, '2026-11-30', 'b').history).toHaveLength(1);
  });
});

describe('Meds card Log button', () => {
  it('logs that card treatment, not the first one, and saves the next date the form shows', () => {
    openMeds([tr({ name: 'First pill', days: 1 }), tr({ name: 'Second pill', days: 2, next: today() })]);
    fireEvent.click(screen.getByRole('button', { name: 'Log Second pill' }));
    const dialog = screen.getByRole('dialog');
    expect((within(dialog).getByLabelText('Log treatment') as HTMLSelectElement).value).toBe('Second pill');
    const shown = (within(dialog).getByTestId('dose-next') as HTMLInputElement).value;
    expect(shown).toBe(addDays(today(), 2));
    fireEvent.click(within(dialog).getByRole('button', { name: /Save treatment log/ }));
    const [first, second] = saved().profiles[0]!.treatments;
    expect(first!.history).toHaveLength(0);
    expect(second!.history.map(h => h.date)).toEqual([today()]);
    expect(second!.next).toBe(shown);
  });
  it('logs an injection from its own card and moves it four weeks on', () => {
    openMeds([tr({ name: 'Cetirizine', days: 1 }), tr({ name: 'Xolair (omalizumab)', kind: 'Injection', days: 28, next: today() })]);
    fireEvent.click(screen.getByRole('button', { name: 'Log Xolair (omalizumab)' }));
    const dialog = screen.getByRole('dialog');
    expect((within(dialog).getByTestId('dose-next') as HTMLInputElement).value).toBe(addDays(today(), 28));
    fireEvent.click(within(dialog).getByRole('button', { name: /Save treatment log/ }));
    const [pill, shot] = saved().profiles[0]!.treatments;
    expect(pill!.history).toHaveLength(0);
    expect(shot!.next).toBe(addDays(today(), 28));
  });
  it('saves a next date the person corrected in the form', () => {
    openMeds([tr({ name: 'Every other day', days: 2, next: today() })]);
    fireEvent.click(screen.getByRole('button', { name: 'Log Every other day' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByTestId('dose-next'), { target: { value: addDays(today(), 5) } });
    expect((within(dialog).getByTestId('dose-next') as HTMLInputElement).value).toBe(addDays(today(), 5));
    fireEvent.click(within(dialog).getByRole('button', { name: /Save treatment log/ }));
    expect(saved().profiles[0]!.treatments[0]!.next).toBe(addDays(today(), 5));
  });
});
