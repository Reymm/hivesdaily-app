// A stored next date in the past (saved by an older build) and the new-treatment reminder default.
import { describe, it, expect, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider } from '@/components/aerd/app-shell';
import { MedsPage } from '@/components/aerd/pages';
import { STORAGE_KEY, addDays, blankProfile, parseBackup, today, type Store, type Treatment } from '@/lib/aerd-store';
import { DEFAULT_REMINDER_TIME, isOverdue, presetTreatment, repairStaleDates, repairStaleNext } from '@/lib/aerd-treatments';
import { planReminders } from '@/lib/aerd-reminders';

const xolair = (o: Partial<Treatment>): Treatment => ({ id: 'x', name: 'Xolair (omalizumab)', kind: 'Injection', days: 28, next: '2026-11-27', dose: '300 mg', reminder: true, time: '09:00', started: '2026-11-27', notes: [], history: [], ...o });
const store = (treatments: Treatment[]): Store => { const p = { ...blankProfile(), treatments }; return { version: 1, active: p.id, profiles: [p] }; };
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!) as Store;
function openMeds(s: Store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/meds'] }), context: { queryClient: new QueryClient() } });
  return render(<RouterContextProvider router={router}><AerdProvider><MedsPage /></AerdProvider></RouterContextProvider>);
}
afterEach(() => localStorage.removeItem(STORAGE_KEY));

describe('a stored next date in the past', () => {
  const on = '2026-11-30';
  it('rolls forward on the treatment rhythm when a dose was logged on that date (the old build saved the logged date as next)', () => {
    const t = xolair({ history: [{ id: 'd', date: '2026-11-27', site: '', effects: [] }] });
    const fixed = repairStaleNext(t, on);
    expect(fixed.next).toBe('2026-12-25');
    expect(isOverdue(fixed, on)).toBe(false);
    expect(fixed.history).toEqual(t.history);
  });
  it('is kept and labelled overdue when nothing was logged for it', () => {
    const t = xolair({});
    expect(repairStaleNext(t, on)).toBe(t);
    expect(isOverdue(t, on)).toBe(true);
  });
  it('the reminder for the next date on the rhythm is scheduled either way', () => {
    const now = new Date(`${on}T10:00:00`);
    for (const t of [xolair({}), repairStaleNext(xolair({ history: [{ id: 'd', date: '2026-11-27', site: '', effects: [] }] }), on)]) {
      const plan = planReminders([t], now);
      expect(plan.length).toBeGreaterThan(0);
      expect(plan[0]!.at!.getTime()).toBeGreaterThan(now.getTime());
      expect(plan[0]!.at!.toLocaleDateString('en-CA')).toBe('2026-12-25');
    }
  });
  it('is repaired and saved when the app opens, and the card never shows a dead past date', () => {
    const past = addDays(today(), -3);
    openMeds(store([xolair({ next: past, started: past, history: [{ id: 'd', date: past, site: '', effects: [] }] })]));
    expect(saved().profiles[0]!.treatments[0]!.next).toBe(addDays(past, 28));
    expect(screen.getByTestId('card-next')).toHaveTextContent('Next due:');
  });
  it('a really missed dose says Overdue on the card, with what to do', () => {
    const past = addDays(today(), -3);
    openMeds(store([xolair({ next: past, started: past })]));
    expect(screen.getByTestId('card-next')).toHaveTextContent('Overdue: was due');
    expect(screen.getByTestId('card-overdue')).toHaveTextContent('Log the dose when you take it');
  });
  it('leaves daily treatments and future dates alone', () => {
    const s = store([xolair({ next: addDays(today(), 5) }), { ...presetTreatment('Cetirizine'), next: '2020-01-01' }]);
    expect(repairStaleDates(s)).toBe(s);
  });
});

describe('reminders start on for new treatments (owner decision, Nov 30, 2026)', () => {
  it('a new treatment starts with its reminder on at 9:00', () => {
    const t = presetTreatment('Cetirizine');
    expect(t.reminder).toBe(true);
    expect(t.time).toBe(DEFAULT_REMINDER_TIME);
    expect(DEFAULT_REMINDER_TIME).toBe('09:00');
    expect(presetTreatment('Xolair (omalizumab)').reminder).toBe(true);
  });
  it('the Add a treatment form starts with the reminder ticked', async () => {
    const s = store([]);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/meds'] }), context: { queryClient: new QueryClient() } });
    render(<RouterContextProvider router={router}><AerdProvider><MedsPage /></AerdProvider></RouterContextProvider>);
    fireEvent.click(screen.getAllByRole('button', { name: 'Add treatment' })[0]!);
    expect(await screen.findByRole('checkbox', { name: 'Remind me when it is due' })).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: /Save treatment/ }));
    expect(saved().profiles[0]!.treatments[0]).toMatchObject({ reminder: true, time: '09:00' });
  });
  it('a log only steroid course has nothing to remind, so it stays off', () => {
    expect(presetTreatment('Steroid course (prednisone or prednisolone)').reminder).toBe(false);
  });
  it('an existing treatment with its reminder off stays off after load', () => {
    const s = store([{ ...presetTreatment('Cetirizine'), reminder: false }]);
    expect(parseBackup(JSON.stringify(s)).profiles[0]!.treatments[0]!.reminder).toBe(false);
    openMeds(s);
    expect(saved().profiles[0]!.treatments[0]!.reminder).toBe(false);
    expect(screen.getByRole('switch', { name: 'Reminder for Cetirizine' })).toHaveAttribute('aria-checked', 'false');
  });
});
