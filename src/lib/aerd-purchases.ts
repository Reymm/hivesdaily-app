// RevenueCat supporter purchases. Native apps only; every function is a quiet no-op on the web.
// Product IDs for later wiring: com.hivesdaily.app.supporter.monthly / com.hivesdaily.app.supporter.tier499 / com.hivesdaily.app.supporter.tier999. HivesDaily's own RevenueCat public keys; buying stays closed while SUPPORTER_OPEN is false.
export const RC_KEYS = { ios: 'appl_qCaUMnbBQCZrRzHcHCmWStuJrod', android: 'goog_asWLVANkqcvkNKgTBNqZafPXCaG' } as const;
export const TIER_PACKAGES: Record<string, string> = { '1.99': '', '4.99': '', '9.99': '' };
export const ENTITLEMENT = 'supporter';
let ready: Promise<typeof import('@revenuecat/purchases-capacitor').Purchases | null> | null = null;

export function initPurchases() {
  if (!ready) ready = (async () => {
    try {
      const { Capacitor } = await import('@capacitor/core');
      const platform = Capacitor.getPlatform();
      if (!Capacitor.isNativePlatform() || (platform !== 'ios' && platform !== 'android')) return null;
      const { Purchases } = await import('@revenuecat/purchases-capacitor');
      await Purchases.configure({ apiKey: RC_KEYS[platform] });
      return Purchases;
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
