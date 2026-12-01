import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { blankProfile } from '@/lib/aerd-store';

const state = vi.hoisted(() => ({ display: 'prompt' as string, requested: 0, delayMs: 0, answer: 'granted' }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } }));
vi.mock('sonner', () => ({ toast: { info: () => {}, error: () => {} } }));
vi.mock('@capacitor/local-notifications', () => {
  const impl: Record<string, (...a: never[]) => unknown> = {
    checkPermissions: async () => ({ display: state.display }),
    requestPermissions: () => { state.requested++; return new Promise(res => setTimeout(() => { state.display = state.answer; res({ display: state.answer }); }, state.delayMs)); },
    getPending: async () => ({ notifications: [] }),
    cancel: async () => {},
    schedule: async ({ notifications }: { notifications: unknown[] }) => ({ notifications }),
  };
  return { LocalNotifications: new Proxy({}, { get: (_t, prop) => prop === 'then' ? undefined : impl[prop as string] }) };
});

import { askNativePermission, resetPermissionAsk, syncNativeReminders } from '@/lib/aerd-reminders';
import { presetTreatment } from '@/lib/aerd-treatments';

const pill = () => ({ id: crypto.randomUUID(), name: 'Cetirizine', kind: 'Pill', days: 1, next: '2099-01-01', dose: '', reminder: true, time: '09:00', started: '', notes: [], history: [] });

// Load the mocked modules once up front: two first-time dynamic imports racing can bypass the mock in vitest.
beforeAll(async () => { await import('@capacitor/core'); await import('@capacitor/local-notifications'); });
beforeEach(() => { state.display = 'prompt'; state.requested = 0; state.delayMs = 0; state.answer = 'granted'; resetPermissionAsk(); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }); });
afterEach(() => { vi.useRealTimers(); });

describe('notification permission prompt (H3)', () => {
  it('waits for a person who takes longer than 4 seconds to tap Allow', async () => {
    state.delayMs = 9000;
    const p = askNativePermission();
    await vi.advanceTimersByTimeAsync(9000);
    expect(await p).toBe(true);
  });
  it('shows one OS prompt when the switch and the sync ask at the same time', async () => {
    state.delayMs = 3000;
    const ask = askNativePermission();
    const sync = syncNativeReminders([{ ...blankProfile(), treatments: [pill()] }]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await ask).toBe(true);
    const sr = await sync; expect(sr, JSON.stringify(sr)).toMatchObject({ ok: true });
    expect(state.requested).toBe(1);
  });
  it('never re-prompts on a save after an Android refusal (prompt-with-rationale)', async () => {
    state.display = 'prompt-with-rationale';
    const r = await syncNativeReminders([{ ...blankProfile(), treatments: [pill()] }]);
    expect(state.requested).toBe(0);
    expect(r).toMatchObject({ ok: false, reason: 'blocked' });
  });
  it('asks at most once per session from saves, and never when blocked in settings', async () => {
    vi.useRealTimers();
    state.answer = 'denied';
    await syncNativeReminders([{ ...blankProfile(), treatments: [pill()] }]);
    state.display = 'prompt';
    await syncNativeReminders([{ ...blankProfile(), treatments: [pill()] }]);
    expect(state.requested).toBe(1);
    state.display = 'denied';
    expect(await askNativePermission()).toBe(false);
    expect(state.requested).toBe(1);
  });
  it('a new treatment (reminder on by default) makes the sync ask once when permission is undecided', async () => {
    vi.useRealTimers();
    const r = await syncNativeReminders([{ ...blankProfile(), treatments: [presetTreatment('Cetirizine', '2099-01-01')] }]);
    expect(state.requested).toBe(1);
    expect(r).toMatchObject({ ok: true });
  });
});
