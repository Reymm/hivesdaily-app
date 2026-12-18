// H5: true per dose logging and reminders for treatments taken more than once a day, plus M3, M5 and M15.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider, useAerd } from '@/components/aerd/app-shell';
import { DueList } from '@/components/aerd/treatment-info';
import { IDX } from '@/lib/aerd-data';
import { STORAGE_KEY, addDays, blankProfile, today, weekView, type Check, type Store, type Treatment } from '@/lib/aerd-store';
import { changeSchedule, doseTimes, dosesOn, logDose, nextDue, presetTreatment, setDosesOn, slotsOn } from '@/lib/aerd-treatments';
import { calendarFile, planReminders } from '@/lib/aerd-reminders';

const tr = (o: Partial<Treatment>): Treatment => ({ id: o.name ?? 'x', name: 'X', kind: 'Pill', days: 1, next: today(), dose: '', reminder: true, time: '09:00', started: '', notes: [], history: [], ...o });
const cetirizine4 = () => tr({ id: 'cet', name: 'Cetirizine', perDay: 4, dose: '10 mg' });
const famotidine2 = () => tr({ id: 'fam', name: 'Famotidine (H2 blocker)', perDay: 2 });
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!) as Store;
const at = (date: string, time: string) => new Date(`${date}T${time}:00`);
const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

function Open({ modal }: { modal: string }) { const { open, ready } = useAerd(); useEffect(() => { if (ready) open(modal); }, [ready]); return null; }
function mount(treatments: Treatment[], children: ReactNode, checks: Check[] = []) {
  const p = { ...blankProfile(), treatments, checks };
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }), context: { queryClient: new QueryClient() } });
  return render(<RouterContextProvider router={router}><AerdProvider>{children}</AerdProvider></RouterContextProvider>);
}
afterEach(() => localStorage.removeItem(STORAGE_KEY));

describe('a 4 times a day cetirizine day', () => {
  const day = '2030-03-04';
  it('gets 4 reminders a day, each at its own time and naming its dose', () => {
    const plan = planReminders([cetirizine4()], at(day, '00:00'));
    expect(plan.map(p => p.daily)).toEqual([{ hour: 9, minute: 0 }, { hour: 13, minute: 0 }, { hour: 17, minute: 0 }, { hour: 21, minute: 0 }]);
    expect(plan.map(p => p.title)).toEqual(['Time for your Cetirizine (dose 1 of 4)', 'Time for your Cetirizine (dose 2 of 4)', 'Time for your Cetirizine (dose 3 of 4)', 'Time for your Cetirizine (dose 4 of 4)']);
    expect(new Set(plan.map(p => p.id)).size).toBe(4);
  });
  it('logs 4 doses on one day, refuses a fifth, and stays due today until the fourth', () => {
    let t = cetirizine4();
    for (let i = 0; i < 3; i++) { t = logDose(t, day); expect(nextDue(t, day)).toBe(day); }
    t = logDose(t, day);
    expect(dosesOn(t, day)).toBe(4);
    expect(slotsOn(t, day)).toEqual([0, 1, 2, 3]);
    expect(nextDue(t, day)).toBe(addDays(day, 1));
    expect(logDose(t, day)).toBe(t);
  });
  it('the check-in logs each ticked dose and its antihistamine count is the number of logged doses', () => {
    mount([cetirizine4()], <Open modal="checkin" />);
    expect(screen.queryByText('Antihistamine doses taken today', { selector: 'legend' })).toBeNull();
    for (const n of [1, 2, 3, 4]) fireEvent.click(screen.getByRole('button', { name: `Cetirizine, dose ${n}` }));
    expect(screen.getByTestId('antihistamine-count')).toHaveTextContent('4 logged');
    fireEvent.click(screen.getByRole('button', { name: /Save check-in/ }));
    const p = saved().profiles[0]!;
    expect(dosesOn(p.treatments[0]!, today())).toBe(4);
    expect(p.checks[0]!.values[IDX.antihistamine]).toBe(4);
  });
  it('up-dosing to 4 a day keeps the history and plans 4 reminders', () => {
    const once = logDose(tr({ id: 'c1', name: 'Cetirizine' }), '2030-03-01');
    const up = changeSchedule(once, { perDay: 4 }, day);
    expect(up.history).toEqual(once.history);
    expect(up.perDay).toBe(4);
    expect(doseTimes(up)).toEqual(['09:00', '13:00', '17:00', '21:00']);
    expect(planReminders([up], at(day, '00:00'))).toHaveLength(4);
    const down = changeSchedule(up, { perDay: 1 }, day);
    expect(down.perDay).toBeUndefined();
    expect(planReminders([down], at(day, '00:00'))).toHaveLength(1);
  });
});

describe('a twice a day famotidine day', () => {
  const day = '2030-03-04';
  it('gets a morning and an evening reminder', () => {
    const plan = planReminders([famotidine2()], at(day, '00:00'));
    expect(plan.map(p => p.daily)).toEqual([{ hour: 9, minute: 0 }, { hour: 21, minute: 0 }]);
    expect(plan[1]!.title).toBe('Time for your Famotidine (dose 2 of 2)');
  });
  it('after the morning dose, the evening dose is still due today, then tomorrow', () => {
    const morning = logDose(famotidine2(), day);
    expect(nextDue(morning, day)).toBe(day);
    const both = logDose(morning, day);
    expect(nextDue(both, day)).toBe(addDays(day, 1));
  });
  it('Home shows the evening dose as the one due', () => {
    mount([logDose(famotidine2(), today())], <DueList />);
    expect(screen.getByText(/Dose 2 of 2/)).toHaveTextContent('21:00');
  });
  it('the dose form logs the evening dose in its own slot', () => {
    mount([logDose(famotidine2(), today())], <Open modal="dose:fam" />);
    expect(screen.getByTestId('dose-count')).toHaveTextContent('1 of 2 doses logged for that date');
    expect((screen.getByRole('combobox', { name: 'Which dose' }) as HTMLSelectElement).value).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: /Save treatment log/ }));
    expect(slotsOn(saved().profiles[0]!.treatments[0]!, today())).toEqual([0, 1]);
  });
  it('weekday schedules with 2 doses get both times on each scheduled day', () => {
    const t = tr({ id: 'wk', name: 'Famotidine', perDay: 2, weekdays: [1, 3, 5] });
    const plan = planReminders([t], at('2030-03-04', '00:00'));
    expect(plan.slice(0, 4).map(p => `${p.at!.getDay()} ${hm(p.at!)}`)).toEqual(['1 09:00', '1 21:00', '3 09:00', '3 21:00']);
    expect(calendarFile(t).match(/BEGIN:VEVENT/g)).toHaveLength(2);
  });
});

describe('once a day treatments stay exactly as they were', () => {
  it('one log per date with no slot, one daily reminder on the original id', () => {
    const t = tr({ id: 'once', name: 'Montelukast' });
    const logged = logDose(t, '2030-03-04', 'l1');
    expect(logged.history).toEqual([{ id: 'l1', date: '2030-03-04', site: '', effects: [] }]);
    expect(logDose(logged, '2030-03-04')).toBe(logged);
    const plan = planReminders([t], at('2030-03-04', '00:00'));
    expect(plan).toHaveLength(1);
    expect(plan[0]!.title).toBe('Time for your Montelukast');
    expect(doseTimes(t)).toEqual(['09:00']);
  });
});

describe('un-ticking in the check-in removes the logged dose (M5)', () => {
  it('a daily treatment ticked by mistake loses its dose when un-ticked', () => {
    const t = logDose(tr({ id: 'd', name: 'Cetirizine' }), today());
    mount([t], <Open modal="checkin" />);
    const button = screen.getByRole('button', { name: 'Cetirizine' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(button);
    fireEvent.click(screen.getByRole('button', { name: /Save check-in/ }));
    expect(saved().profiles[0]!.treatments[0]!.history).toEqual([]);
  });
  it('an interval injection un-ticked is due again that day, not 4 weeks out', () => {
    const day = '2030-03-04';
    const x = logDose(tr({ id: 'x', name: 'Xolair (omalizumab)', kind: 'Injection', days: 28, next: day }), day);
    expect(x.next).toBe(addDays(day, 28));
    const undone = setDosesOn(x, day, []);
    expect(undone.history).toEqual([]);
    expect(undone.next).toBe(day);
  });
});

describe('unanswered check-in questions are never saved as None or 0 (M3)', () => {
  it('saving only a trigger records the rest as skipped, and the day adds nothing to the weekly averages', () => {
    mount([], <Open modal="checkin" />);
    fireEvent.click(screen.getByRole('button', { name: 'Stress' }));
    fireEvent.click(screen.getByRole('button', { name: /Save check-in/ }));
    const c = saved().profiles[0]!.checks[0]!;
    expect(c.triggers).toEqual(['Stress']);
    expect(c.skipped).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(weekView([c])).toMatchObject({ days: 1, hives: null, itch: null, sleep: null });
  });
  it('older check-ins with no skipped list still count as before', () => {
    const c: Check = { id: 'c', date: today(), values: [2, 1, 0, 0, 0, 2, 0, 4], swelling: [], taken: [], pills: {}, triggers: [], note: '' };
    expect(weekView([c])).toMatchObject({ days: 1, hives: 2, itch: 1 });
  });
});

describe('a schedule can be changed without losing history (M15)', () => {
  it('daily to every 4 weeks and back keeps every log and note', () => {
    const t = { ...logDose(tr({ id: 's', name: 'Custom' }), '2030-03-01'), notes: [{ id: 'n', date: '2030-03-01', text: 'tired' }] };
    const interval = changeSchedule(t, { days: 28 }, '2030-03-04');
    expect(interval.next).toBe('2030-03-04');
    expect(interval.history).toEqual(t.history);
    expect(interval.notes).toEqual(t.notes);
    const weekdays = changeSchedule(interval, { days: 1, weekdays: [1, 4] }, '2030-03-04');
    expect(weekdays.weekdays).toEqual([1, 4]);
    expect(weekdays.history).toEqual(t.history);
  });
  it('the Meds card offers the schedule, times a day and kind', () => {
    const p = { ...blankProfile(), treatments: [presetTreatment('Cetirizine')] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/meds'] }), context: { queryClient: new QueryClient() } });
    render(<RouterContextProvider router={router}><AerdProvider><MedsHost /></AerdProvider></RouterContextProvider>);
    const editor = screen.getByTestId('schedule-editor');
    fireEvent.change(within(editor).getByRole('combobox', { name: 'Times a day for Cetirizine' }), { target: { value: '4' } });
    expect(saved().profiles[0]!.treatments[0]!.perDay).toBe(4);
    expect(screen.getAllByLabelText(/Reminder time for Cetirizine, dose/)).toHaveLength(4);
  });
});

import { MedsPage } from '@/components/aerd/pages';
function MedsHost() { return <MedsPage />; }
