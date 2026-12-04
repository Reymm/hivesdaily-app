// initPurchases must resolve even though the native plugin proxy answers .then (thenable adoption would hang).
import { describe, expect, it, vi } from 'vitest';
vi.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: () => 'ios', isNativePlatform: () => true } }));
const configure = vi.fn(async () => undefined);
const thenable = new Proxy({ configure }, { get(t, p) { if (p === 'then') return (res: () => void) => { void res; /* never settles */ }; return Reflect.get(t, p); } });
vi.mock('@revenuecat/purchases-capacitor', () => ({ Purchases: thenable }));
describe('purchases shield', () => {
  it('initPurchases resolves with the plugin instead of hanging', async () => {
    const { initPurchases } = await import('@/lib/aerd-purchases');
    const P = await Promise.race([initPurchases(), new Promise(r => setTimeout(() => r('HUNG'), 1000))]);
    expect(P).not.toBe('HUNG');
    expect(P).not.toBeNull();
    expect(configure).toHaveBeenCalledTimes(1);
  });
});
