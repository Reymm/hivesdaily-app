import { describe, it, expect, vi, beforeEach } from 'vitest';
import { blankProfile } from '@/lib/aerd-store';

// A fake LocalNotifications plugin shaped like Capacitor's: a Proxy that answers every property, `then` included.
// If any code awaited the proxy itself, `then` would be called and never settle, and these tests would time out.
const state = vi.hoisted(() => ({ display: 'granted' as string, pending: [] as { id: number }[], requested: 0, failSchedule: false, scheduleCalls: 0, thenCalls: 0 }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' } }));
vi.mock('@capacitor/local-notifications', () => {
  const impl: Record<string, (...a: never[]) => unknown> = {
    checkPermissions: async () => ({ display: state.display }),
    requestPermissions: async () => { state.requested++; state.display = 'granted'; return { display: 'granted' }; },
    getPending: async () => ({ notifications: [...state.pending] }),
    cancel: async ({ notifications }: { notifications: { id: number }[] }) => { const ids = new Set(notifications.map(n => n.id)); state.pending = state.pending.filter(n => !ids.has(n.id)); },
    schedule: async ({ notifications }: { notifications: { id: number }[] }) => { state.scheduleCalls++; if (state.failSchedule) throw new Error('Scheduling failed on the phone'); state.pending.push(...notifications.map(n => ({ id: n.id }))); return { notifications }; },
  };
  const LocalNotifications = new Proxy({}, { get: (_t, prop) => prop === 'then' ? (() => { state.thenCalls++; /* never settles */ }) : impl[prop as string] });
  return { LocalNotifications };
});

import { syncNativeReminders, cancelAllReminders, nativePermissionState, pendingReminderCount, sendTestReminder, MAX_PENDING } from '@/lib/aerd-reminders';

const pill = (o: object = {}) => ({ id: crypto.randomUUID(), name: 'Custom pill', kind: 'Pill', days: 2, next: '2099-01-01', dose: '', reminder: true, time: '09:00', started: '', notes: [], history: [], ...o });
const shot = (o: object = {}) => pill({ name: 'Xolair (omalizumab)', kind: 'Injection', days: 28, dose: '300 mg', ...o });
const prof = (treatments: ReturnType<typeof pill>[]) => ({ ...blankProfile(), treatments });

beforeEach(() => { state.display = 'granted'; state.pending = []; state.requested = 0; state.failSchedule = false; state.scheduleCalls = 0; state.thenCalls = 0; });

describe('native reminders', () => {
  it('never awaits the plugin proxy itself', async () => {
    expect(await nativePermissionState()).toBe('granted');
    expect(await pendingReminderCount()).toBe(0);
    expect(await sendTestReminder()).toBe(true);
    const r = await syncNativeReminders([prof([pill()])]);
    expect(r.ok).toBe(true);
    expect(state.thenCalls).toBe(0);
  });
  it('rescheduling replaces and never stacks', async () => {
    const p = prof([pill()]);
    await syncNativeReminders([p]); await syncNativeReminders([p]); await syncNativeReminders([p]);
    expect(state.pending).toHaveLength(12);
  });
  it('keeps at most 60 reminders waiting, soonest first', async () => {
    const r = await syncNativeReminders([prof(Array.from({ length: 8 }, (_, i) => pill({ next: `2099-01-0${i + 1}` })))]);
    expect(r).toMatchObject({ ok: true, scheduled: MAX_PENDING });
    expect(state.pending).toHaveLength(MAX_PENDING);
  });
  it('keeps every profile reminders when the active profile changes, and ids never collide (pills and injections)', async () => {
    const a = prof([pill(), shot()]); const b = prof([pill()]);
    await syncNativeReminders([a, b]);
    expect(state.pending).toHaveLength(12 + 12 + 12);
    expect(new Set(state.pending.map(n => n.id)).size).toBe(state.pending.length);
  });
  it('dropping a profile cancels only that profile reminders; deleting everything cancels all', async () => {
    const a = prof([pill()]); const b = prof([shot()]);
    await syncNativeReminders([a, b]);
    await syncNativeReminders([a]);
    expect(state.pending).toHaveLength(12);
    await cancelAllReminders();
    expect(state.pending).toHaveLength(0);
  });
  it('asks for permission on sync when treatments came from a backup and the phone was never asked', async () => {
    state.display = 'prompt';
    const r = await syncNativeReminders([prof([pill()])]);
    expect(state.requested).toBe(1);
    expect(r.ok).toBe(true);
  });
  it('returns a real error instead of a silent false', async () => {
    state.display = 'denied';
    expect(await syncNativeReminders([prof([pill()])])).toMatchObject({ ok: false, reason: 'blocked' });
    state.display = 'granted'; state.failSchedule = true;
    expect(await syncNativeReminders([prof([pill()])])).toMatchObject({ ok: false, reason: 'error', message: 'Scheduling failed on the phone' });
  });
});
