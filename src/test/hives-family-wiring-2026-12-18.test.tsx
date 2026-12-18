/**
 * Matt, 18 Dec 2026: HivesDaily carries AERDaily's internal shell wiring, not only its screens.
 * Reminders (permission, scheduling, cancel and reschedule, time zones), RevenueCat (store timeouts, own IDs),
 * newest edit wins between devices, and the native plugin config the phone builds ship.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { blankProfile, onePerDay, stampCheck, type Check } from '@/lib/aerd-store';
import { syncStores } from '@/lib/fleet-backup/sync';

const state = vi.hoisted(() => ({
  display: 'prompt' as string, pending: [] as { id: number }[], requested: 0, scheduled: [] as { id: number; schedule: { at?: Date; on?: { hour: number; minute: number } } }[],
  rc: { configure: 'ok' as 'ok' | 'hang', purchase: 'ok' as 'ok' | 'hang' | 'cancel', active: false, configured: [] as string[] },
}));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } }));
vi.mock('@capacitor/local-notifications', () => {
  const impl: Record<string, (...a: never[]) => unknown> = {
    checkPermissions: async () => ({ display: state.display }),
    requestPermissions: async () => { state.requested++; return { display: state.display === 'prompt' ? 'denied' : state.display }; },
    getPending: async () => ({ notifications: [...state.pending] }),
    cancel: async ({ notifications }: { notifications: { id: number }[] }) => { const ids = new Set(notifications.map(n => n.id)); state.pending = state.pending.filter(n => !ids.has(n.id)); },
    schedule: async ({ notifications }: { notifications: typeof state.scheduled }) => { state.scheduled.push(...notifications); state.pending.push(...notifications.map(n => ({ id: n.id }))); return { notifications }; },
  };
  return { LocalNotifications: new Proxy({}, { get: (_t, prop) => prop === 'then' ? undefined : impl[prop as string] }) };
});
const never = () => new Promise<never>(() => {});
vi.mock('@revenuecat/purchases-capacitor', () => {
  const pkg = (identifier: string, product: string) => ({ identifier, product: { identifier: product, priceString: '$1.99' } });
  const impl: Record<string, (...a: never[]) => unknown> = {
    configure: async ({ apiKey }: { apiKey: string }) => { if (state.rc.configure === 'hang') return never(); state.rc.configured.push(apiKey); },
    getOfferings: async () => ({ all: { default: { availablePackages: [pkg('$rc_monthly', 'com.hivesdaily.app.supporter.monthly'), pkg('supporter_monthly_499', 'com.hivesdaily.app.supporter.tier499'), pkg('supporter_monthly_999', 'com.hivesdaily.app.supporter.tier999')] } }, current: null }),
    purchasePackage: async () => { if (state.rc.purchase === 'hang') return never(); if (state.rc.purchase === 'cancel') throw { userCancelled: true }; state.rc.active = true; return { customerInfo: { entitlements: { active: { supporter: {} } } } }; },
    restorePurchases: async () => ({ customerInfo: { entitlements: { active: state.rc.active ? { supporter: {} } : {} } } }),
    getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: state.rc.active ? { supporter: {} } : {} } } }),
  };
  return { Purchases: new Proxy({}, { get: (_t, prop) => prop === 'then' ? (() => { /* a Capacitor proxy's then never settles */ }) : impl[prop as string] }) };
});

import { planReminders, syncNativeReminders, resetPermissionAsk } from '@/lib/aerd-reminders';
import * as purchases from '@/lib/aerd-purchases';

const src = (p: string) => readFileSync(resolve(__dirname, '..', '..', p), 'utf8');
const pill = (o: object = {}) => ({ id: 't-' + Math.random(), name: 'Cetirizine', kind: 'Pill', days: 1, next: '2099-01-01', dose: '', reminder: true, time: '08:30', started: '', notes: [], history: [], ...o });
const prof = (treatments: ReturnType<typeof pill>[]) => ({ ...blankProfile(), treatments });

beforeEach(() => {
  state.display = 'prompt'; state.pending = []; state.requested = 0; state.scheduled = [];
  state.rc = { configure: 'ok', purchase: 'ok', active: false, configured: [] };
  resetPermissionAsk(); purchases.resetPurchases();
});

describe('reminders: same wiring as AERDaily', () => {
  it('asks once, in context; a no schedules nothing and is never asked again', async () => {
    const r = await syncNativeReminders([prof([pill()])]);
    expect(r).toMatchObject({ ok: false, reason: 'blocked' });
    expect(state.requested).toBe(1);
    expect(state.scheduled).toHaveLength(0);
    state.display = 'denied';
    await syncNativeReminders([prof([pill()])]);
    expect(state.requested).toBe(1);
  });
  it('schedules once allowed, and an edit replaces the plan instead of stacking', async () => {
    state.display = 'granted';
    const t = pill({ days: 7, next: '2099-03-01', time: '09:00' });
    await syncNativeReminders([prof([t])]);
    const first = state.pending.length;
    expect(first).toBeGreaterThan(0);
    await syncNativeReminders([prof([{ ...t, time: '20:15' }])]);
    expect(state.pending).toHaveLength(first);
    expect(state.scheduled.slice(-first).every(n => n.schedule.at!.getHours() === 20 && n.schedule.at!.getMinutes() === 15)).toBe(true);
  });
  it('turning a reminder off, or deleting the treatment, cancels what the phone holds', async () => {
    state.display = 'granted';
    const t = pill();
    await syncNativeReminders([prof([t])]);
    expect(state.pending.length).toBe(1);
    await syncNativeReminders([prof([{ ...t, reminder: false }])]);
    expect(state.pending).toHaveLength(0);
    await syncNativeReminders([prof([t])]);
    await syncNativeReminders([prof([])]);
    expect(state.pending).toHaveLength(0);
  });
  it('keeps the wall clock time across a daylight saving change, in whatever zone the phone is in', () => {
    const t = pill({ days: 1, weekdays: [0, 1, 2, 3, 4, 5, 6], time: '08:30' });
    const plan = planReminders([t as never], new Date('2027-03-10T12:00:00'));
    expect(plan.length).toBeGreaterThan(5);
    expect(plan.every(p => p.at && p.at.getHours() === 8 && p.at.getMinutes() === 30)).toBe(true);
    const daily = planReminders([pill({ days: 1, time: '07:05' }) as never], new Date('2027-11-06T12:00:00'));
    expect(daily).toEqual([expect.objectContaining({ daily: { hour: 7, minute: 5 } })]);
  });
  it('tops up on return to the app, and unreadable logs keep their reminders (as BroncDaily)', () => {
    const extras = src('src/components/aerd/extras.tsx');
    const hook = extras.slice(extras.indexOf('export function useReminderNotifications'));
    expect(hook).toMatch(/addEventListener\('visibilitychange',resume\)/);
    expect(hook).toMatch(/removeEventListener\('visibilitychange',resume\)/);
    expect(hook).toMatch(/if\(!localStorage\.getItem\(STORAGE_KEY\)\)void cancelAllReminders\(\)/);
    expect(src('src/lib/aerd-reminders.ts')).not.toMatch(/Reminder check-in Settings/);
  });
});

describe('native wrapper config shipped by the plugin (the same in AERDaily, BroncDaily and HivesDaily)', () => {
  it('Android: POST_NOTIFICATIONS, boot restore and a default channel come from @capacitor/local-notifications 7', () => {
    const pkg = JSON.parse(src('node_modules/@capacitor/local-notifications/package.json')) as { version: string };
    expect(pkg.version.startsWith('7.')).toBe(true);
    const manifest = src('node_modules/@capacitor/local-notifications/android/src/main/AndroidManifest.xml');
    expect(manifest).toContain('android.permission.POST_NOTIFICATIONS');
    expect(manifest).toContain('android.permission.RECEIVE_BOOT_COMPLETED');
    expect(manifest).toContain('LocalNotificationRestoreReceiver');
    expect(src('node_modules/@capacitor/local-notifications/android/src/main/java/com/capacitorjs/plugins/localnotifications/LocalNotificationManager.java')).toContain('DEFAULT_NOTIFICATION_CHANNEL_ID = "default"');
  });
  it('iOS: asks for alert, badge and sound, and shows a reminder while the app is open', () => {
    const h = src('node_modules/@capacitor/local-notifications/ios/Sources/LocalNotificationsPlugin/LocalNotificationsHandler.swift');
    expect(h).toContain('requestAuthorization(options: [.badge, .alert, .sound])');
    expect(h).toMatch(/willPresent[\s\S]*\.alert/);
  });
  it('every reminder is scheduled allowWhileIdle, as in AERDaily', () => {
    expect(src('src/lib/aerd-reminders.ts').match(/allowWhileIdle: true/g)?.length).toBeGreaterThanOrEqual(3);
  });
});

describe('RevenueCat: AERDaily module, HivesDaily IDs', () => {
  it('configures with HivesDaily’s own Android key only, and no sister app key is anywhere in it', async () => {
    const values = JSON.parse(src('scripts/fleet-payment-values.json')) as Record<string, string[]>;
    const file = src('src/lib/aerd-purchases.ts');
    for (const [app, list] of Object.entries(values)) for (const v of list.filter(x => /^(appl|goog)_/.test(x))) expect(file.includes(v)).toBe(app === 'hivesdaily');
    expect(await purchases.initPurchases()).not.toBeNull();
    expect(state.rc.configured).toEqual([purchases.RC_KEYS.android]);
    expect(values['hivesdaily']).toContain(purchases.RC_KEYS.android);
    expect(purchases.ENTITLEMENT).toBe('supporter');
    expect(purchases.TIER_PACKAGES).toEqual({ '1.99': '$rc_monthly', '4.99': 'supporter_monthly_499', '9.99': 'supporter_monthly_999' });
  });
  it('a store that never answers times out instead of spinning forever, and the next try reconnects', async () => {
    purchases.PURCHASE_TIMEOUTS.configure = 30;
    state.rc.configure = 'hang';
    expect(await purchases.initPurchases()).toBeNull();
    state.rc.configure = 'ok';
    expect(await purchases.initPurchases()).not.toBeNull();
    purchases.PURCHASE_TIMEOUTS.configure = 15_000;
  });
  it('purchase: done unlocks the entitlement; a dismissed sheet is cancelled; a hung sheet throws the plain store message', async () => {
    expect(await purchases.isSupporter()).toBe(false);
    state.rc.purchase = 'cancel';
    expect(await purchases.buyTier('4.99')).toBe('cancelled');
    state.rc.purchase = 'ok';
    expect(await purchases.buyTier('4.99')).toBe('done');
    expect(await purchases.isSupporter()).toBe(true);
    expect(await purchases.restorePurchases()).toBe(true);
    purchases.PURCHASE_TIMEOUTS.purchase = 30;
    state.rc.purchase = 'hang';
    await expect(purchases.buyTier('1.99')).rejects.toThrow(purchases.STORE_TIMEOUT_MESSAGE);
    purchases.PURCHASE_TIMEOUTS.purchase = 60_000;
  });
  it('every package resolves to a HivesDaily store product with a price', async () => {
    const opts = await purchases.loadSupporterOptions();
    expect(Object.values(opts).map(p => p.product.identifier)).toEqual(['com.hivesdaily.app.supporter.monthly', 'com.hivesdaily.app.supporter.tier499', 'com.hivesdaily.app.supporter.tier999']);
  });
});

describe('two devices: the newest edit wins (AERDaily 36a2514)', () => {
  const check = (o: Partial<Check> = {}): Check => ({ id: 'c1', date: '2026-12-18', values: Array(7).fill(0) as number[], swelling: [], taken: [], pills: {}, triggers: [], note: '', ...o } as Check);
  it('saving an unchanged day keeps it and its edit time exactly; a real change gets a new time', () => {
    const before = check({ note: 'x', at: '2026-12-18T08:00:00.000Z' });
    const { at: _a, ...same } = before;
    expect(stampCheck(before, same, '2026-12-18T09:00:00.000Z')).toBeNull();
    expect(stampCheck(before, { ...same, note: 'y' }, '2026-12-18T09:00:00.000Z')).toMatchObject({ note: 'y', at: '2026-12-18T09:00:00.000Z' });
  });
  it('both devices edit the same day: the later edit wins in both directions, never the older one', () => {
    const base = { profiles: [{ id: 'p', checks: [check({ note: 'base', at: '2026-12-18T07:00:00.000Z' })] }] };
    const phone = { profiles: [{ id: 'p', checks: [check({ note: 'phone', at: '2026-12-18T09:00:00.000Z' })] }] };
    const web = { profiles: [{ id: 'p', checks: [check({ note: 'web', at: '2026-12-18T08:00:00.000Z' })] }] };
    expect(syncStores(base, phone, web, 'at').profiles[0]!.checks[0]!.note).toBe('phone');
    expect(syncStores(base, web, phone, 'at').profiles[0]!.checks[0]!.note).toBe('phone');
  });
  it('two different entries on one date keep only the one edited last', () => {
    const s = { profiles: [{ checks: [{ date: '2026-12-18', at: '2026-12-18T07:00:00Z', id: 'a' }, { date: '2026-12-18', at: '2026-12-18T09:00:00Z', id: 'b' }] }] };
    expect(onePerDay(s).profiles[0]!.checks.map(c => c.id)).toEqual(['b']);
  });
  it('the backup merge and the sign in join both use the edit time', () => {
    expect(src('src/components/aerd/extras.tsx')).toMatch(/mergeForBackup\(localStorage,FLEET_KEY,user\.id,store,remote\.data,d=>onePerDay\(backupSchema\.parse\(d\)\),HIVES_JOIN\.perDayNewest\)/);
    expect(src('src/components/aerd/extras.tsx')).toMatch(/HIVES_JOIN=\{perDay:\['checks'\],perDayNewest:'at'/);
    expect(src('src/components/aerd/fleet-backup-app.tsx')).toMatch(/join: HIVES_JOIN/);
    expect(src('src/components/aerd/health-forms.tsx')).toMatch(/stampCheck\(existing,/);
  });
});
