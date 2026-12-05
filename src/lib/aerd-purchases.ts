// RevenueCat supporter purchases. Native apps only; every function is a quiet no-op on the web.
// Product IDs for later wiring: com.hivesdaily.app.supporter.monthly / com.hivesdaily.app.supporter.tier499 / com.hivesdaily.app.supporter.tier999. HivesDaily's own RevenueCat public keys; buying is on (SUPPORTER_OPEN in extras.tsx), the same state as AERDaily.
export const RC_KEYS = { ios: 'appl_qCaUMnbBQCZrRzHcHCmWStuJrod', android: 'goog_asWLVANkqcvkNKgTBNqZafPXCaG' } as const;
export const TIER_PACKAGES: Record<string, string> = { '1.99': '$rc_monthly', '4.99': 'supporter_monthly_499', '9.99': 'supporter_monthly_999' };
export const ENTITLEMENT = 'supporter';
// Capacitor plugin proxies answer every property, including .then, so awaiting
// one (thenable adoption) hangs forever. shieldPurchases answers .then with
// undefined and binds methods to the real plugin, so no promise ever
// resolves with the raw proxy. (Ported from AERDaily f5604a2, as in N-ERD Daily.)
function shieldPurchases<T extends object>(raw: T): T {
  return new Proxy(raw, {
    get(target, prop, receiver) {
      if (prop === 'then') return undefined;
      const value = Reflect.get(target, prop, receiver);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

let ready: Promise<typeof import('@revenuecat/purchases-capacitor').Purchases | null> | null = null;

export function initPurchases() {
  if (!ready) ready = (async () => {
    try {
      const { Capacitor } = await import('@capacitor/core');
      const platform = Capacitor.getPlatform();
      if (!Capacitor.isNativePlatform() || (platform !== 'ios' && platform !== 'android')) return null;
      const { Purchases } = await import('@revenuecat/purchases-capacitor');
      const shielded = shieldPurchases(Purchases);
      await shielded.configure({ apiKey: RC_KEYS[platform] });
      return shielded;
    } catch { return null; }
  })();
  return ready;
}

function active(info: { entitlements?: { active?: Record<string, unknown> } } | undefined) { return Boolean(info?.entitlements?.active?.[ENTITLEMENT]); }

export async function isSupporter() { const P = await initPurchases(); if (!P) return false; try { return active((await P.getCustomerInfo()).customerInfo); } catch { return false; } }

/** 'done' on success, 'cancelled' when the store sheet was dismissed. Throws on other errors. */
export async function buyTier(tier: string): Promise<'done' | 'cancelled'> {
  const P = await initPurchases(); if (!P) throw new Error('Purchases are only available in the phone app.');
  const offerings = await P.getOfferings();
  const offering = offerings.all?.['default'] ?? offerings.current;
  const pkg = offering?.availablePackages.find(p => p.identifier === TIER_PACKAGES[tier]);
  if (!pkg) throw new Error('That supporter option is not available right now.');
  try { await P.purchasePackage({ aPackage: pkg }); return 'done'; }
  catch (e) { const err = e as { userCancelled?: boolean; code?: string | number }; if (err?.userCancelled || String(err?.code) === '1' || err?.code === 'PURCHASE_CANCELLED') return 'cancelled'; throw e; }
}

export async function restorePurchases() { const P = await initPurchases(); if (!P) return false; return active((await P.restorePurchases()).customerInfo); }
