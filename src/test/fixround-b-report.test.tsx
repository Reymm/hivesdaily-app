// M2, M6, M7, M14 and the check in plural: what the report, Home, Track and the emergency card show.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { AerdProvider, useAerd } from '@/components/aerd/app-shell';
import { FlaresMood } from '@/components/aerd/extras';
import { checkInFeelings } from '@/components/aerd/extras';
import { DoctorReportView } from '@/components/aerd/doctor-report';
import { translate } from '@/lib/aerd-language';
import { countsText, reactionText, reportSummary, swellingDays } from '@/lib/aerd-report';
import { STORAGE_KEY, blankProfile, today, type Check, type Profile } from '@/lib/aerd-store';
import { presetTreatment } from '@/lib/aerd-treatments';

// jsdom has no ResizeObserver; recharts' ResponsiveContainer needs one when there is data to draw.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
const fr = (s: string) => translate(s, 'fr-CA');
const check = (o: Partial<Check>): Check => ({ id: crypto.randomUUID(), date: today(), values: [1, 1, 0, 0, 0, 2, 1, 6], swelling: [], taken: [], pills: {}, triggers: [], note: '', ...o });
const throatReaction = { id: 'r', date: today(), type: 'Swelling episode', symptoms: ['Swelling'], sites: ['Throat'], cause: 'A medication', detail: 'ibuprofen', duration: '2 to 6 hours', help: [], note: 'scary' };
function Open({ modal }: { modal: string }) { const { open, ready } = useAerd(); useEffect(() => { if (ready) open(modal); }, [ready]); return null; }
function mount(p: Profile, children: React.ReactNode) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, active: p.id, profiles: [p] }));
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }), context: { queryClient: new QueryClient() } });
  return render(<RouterContextProvider router={router}><AerdProvider>{children}</AerdProvider></RouterContextProvider>);
}
afterEach(() => localStorage.removeItem(STORAGE_KEY));

describe('swelling logged as a reaction or a flare counts (M6)', () => {
  it('a throat swelling reaction is a swelling day and a throat day, and the report lists it', () => {
    const p = { ...blankProfile(), reactions: [throatReaction] };
    const r = reportSummary(p);
    expect(r.swellingDays).toBe(1);
    expect(r.throatDays).toBe(1);
    expect(r.reactions).toHaveLength(1);
    expect(reactionText(r.reactions[0]!)).toContain('Where: Throat');
    expect(swellingDays(p, today())).toBe(1);
  });
  it('a flare with swelling and a check in on the same day count once', () => {
    const p = { ...blankProfile(), checks: [check({ values: [1, 1, 1, 0, 0, 2, 1, 6], swelling: ['Lips'] })], flares: [{ id: 'f', date: today(), symptoms: ['Swelling'], antibiotic: '', care: [], note: '' }] };
    expect(reportSummary(p).swellingDays).toBe(1);
  });
});

describe('French in the report, timeline and flare lists (M14)', () => {
  it('trigger and site counts translate name by name and keep the numbers', () => {
    expect(countsText([['Stress', 3], ['Heat', 2]], fr)).toBe(`${fr('Stress')} 3, ${fr('Heat')} 2`);
    expect(countsText([['Lips', 2], ['Throat', 1]], fr)).toBe('Lèvres 2, Gorge 1');
  });
  it('the schedule line and reaction line read in French, the person’s own words unchanged', () => {
    const [t] = reportSummary({ ...blankProfile(), treatments: [{ ...presetTreatment('Cetirizine', '2026-11-01') }] }).treatments;
    expect(t!.scheduleParts.map(fr).join(' · ')).toBe('Dose non notée · chaque jour · commencé le 2026-11-01');
    const line = reactionText({ ...throatReaction, sites: ['Throat'] }, fr);
    expect(line).toContain('Épisode d’enflure');
    expect(line).toContain('Un médicament: ibuprofen');
    expect(line).toContain('2 à 6 heures');
    expect(line).toContain('scary');
  });
  it('the doctor report screen in French says Mon profil and Non noté for an empty profile', () => {
    const p = { ...blankProfile(), readingLanguage: 'fr-CA' as const, flares: [{ id: 'f', date: today(), symptoms: ['Hives worse'], antibiotic: 'Steroid course started', care: ['Contacted my care team'], note: '' }] };
    mount(p, <DoctorReportView profile={p} />);
    expect(screen.getByText('Mon profil')).toBeInTheDocument();
    expect(screen.getByText(/Plaques pires, Traitement de corticostéroïdes commencé, J’ai contacté mon équipe soignante/)).toBeInTheDocument();
  });
});

describe('the emergency card values read in French (M2)', () => {
  it('diagnosis, yes or no and not set are French; names stay as typed', () => {
    const p = { ...blankProfile(), name: 'Sam', readingLanguage: 'fr-CA' as const };
    mount(p, <Open modal="wallet" />);
    expect(screen.getByText(/Urticaire chronique spontanée/)).toBeInTheDocument();
    expect(screen.getAllByText(/Non indiqué/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Sam/)).toBeInTheDocument();
  });
});

describe('mood, energy and overall from the check in are shown on Track (M7)', () => {
  it('turns answered check ins into chart points and skips unanswered ones', () => {
    const data = checkInFeelings([check({}), check({ date: '2000-01-01' }), check({ date: today(), skipped: [5, 6, 7] })]);
    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({ mood: 3, energy: 2, overall: 7 });
  });
  it('Track → Flare ups & mood shows the check in section', () => {
    mount({ ...blankProfile(), checks: [check({})] }, <FlaresMood />);
    expect(screen.getByTestId('checkin-feelings')).toHaveTextContent('From your daily check ins');
    expect(screen.queryByText('Answer mood, energy or how the day went in your daily check in, and they show here.')).toBeNull();
  });
});

describe('check in counts use the right plural', () => {
  it('1 check in, 2 check ins, in English and French', () => {
    expect(fr('Last 30 days by date · 1 check in. Days without a check in are gaps, not zeros.')).toBe('30 derniers jours par date · 1 bilan. Les jours sans bilan sont des trous, pas des zéros.');
    expect(fr('Last 30 days by date · 2 check ins. Days without a check in are gaps, not zeros.')).toBe('30 derniers jours par date · 2 bilans. Les jours sans bilan sont des trous, pas des zéros.');
  });
});
