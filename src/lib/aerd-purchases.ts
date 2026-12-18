// RevenueCat supporter purchases. Native apps only; every function is a quiet no-op on the web.
// Copied from AERDaily (screenshot-to-sight-2955 781b434, src/lib/aerd-purchases.ts): boxed plugin, store timeouts,
// a failed connect retried on the next call. Only HivesDaily's own keys, packages and products are here.
// Store products: com.hivesdaily.app.supporter.monthly / com.hivesdaily.app.supporter.tier499 / com.hivesdaily.app.supporter.tier999.
// HivesDaily's own RevenueCat public SDK keys (safe to ship in the app; checked by scripts/check-no-foreign-payments.mjs).
export const RC_KEYS = { ios: 'appl_qCaUMnbBQCZrRzHcHCmWStuJrod', android: 'goog_asWLVANkqcvkNKgTBNqZafPXCaG' } as const;
export const TIER_PACKAGES: Record<string, string> = {
  "1.99": "$rc_monthly",
  "4.99": "supporter_monthly_499",
  "9.99": "supporter_monthly_999",
};
export const ENTITLEMENT = "supporter";

/**
 * Timeouts (ms). configure and getOfferings never show UI, so 15 s is generous.
 * purchasePackage and restorePurchases can present Apple/Google sheets (Face ID, password, 2FA), so they get 60 s.
 * If a purchase finishes after its timeout, SUPPORTER_LATE_PURCHASE is dispatched so the screen can still thank the user.
 * Mutable only so tests can shorten them.
 */
export const PURCHASE_TIMEOUTS = {
  configure: 15_000,
  offerings: 15_000,
  purchase: 60_000,
  restore: 60_000,
  customer: 15_000,
};

export const STORE_TIMEOUT_MESSAGE = "The store didn't respond. Please try again.";
export const TIER_UNAVAILABLE_MESSAGE = "That supporter option is not available right now.";
export const OPTIONS_UNAVAILABLE_MESSAGE = "Supporter options are not available right now.";
export const NOT_NATIVE_MESSAGE = "Purchases are only available in the phone app.";
export const SUPPORTER_LATE_PURCHASE = "hives-supporter-late-purchase";

export class StoreTimeoutError extends Error {
  constructor(public step: "configure" | "offerings" | "purchase" | "restore" | "customer") {
    super(STORE_TIMEOUT_MESSAGE);
    this.name = "StoreTimeoutError";
  }
}

function withTimeout<T>(p: Promise<T>, step: StoreTimeoutError["step"]): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new StoreTimeoutError(step)), PURCHASE_TIMEOUTS[step]);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

type PurchasesApi = typeof import("@revenuecat/purchases-capacitor").Purchases;
type Pkg = Awaited<ReturnType<PurchasesApi["getOfferings"]>>["current"] extends infer O
  ? O extends { availablePackages: (infer P)[] }
    ? P
    : never
  : never;
let ready: Promise<PurchasesApi | null> | null = null;

/** A Capacitor plugin is a Proxy whose .then forwards to a native method that never settles, so any promise resolved with the raw proxy hangs forever (thenable adoption). Hand callers a shielded view with no .then; method calls still go to the real plugin. */
function shieldPurchases<T extends object>(obj: T): T {
  return new Proxy(obj, {
    get(target, prop, receiver) {
      if (prop === "then") return undefined;
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function"
        ? (value as (...args: never[]) => unknown).bind(target)
        : value;
    },
  });
}
/** Configures RevenueCat once. A failed or timed-out attempt is forgotten, so the next call retries cleanly. */
function connect(): Promise<PurchasesApi | null> {
  if (!ready) {
    const attempt = withTimeout(
      (async () => {
        const { Capacitor } = await import("@capacitor/core");
        const platform = Capacitor.getPlatform();
        if (!Capacitor.isNativePlatform() || (platform !== "ios" && platform !== "android"))
          return null;
        const { Purchases } = await import("@revenuecat/purchases-capacitor");
        await Purchases.configure({ apiKey: RC_KEYS[platform] });
        // Box the plugin in a plain object: never resolve a promise with the Capacitor proxy itself.
        // Its .then forwards to a native method that never settles, so `return Purchases` hung connect() forever on device.
        return { Purchases: shieldPurchases(Purchases) };
      })(),
      "configure",
    ).then((box) => (box?.Purchases ?? null) as PurchasesApi | null);
    ready = attempt;
    attempt.catch(() => {
      if (ready === attempt) ready = null;
    });
  }
  return ready;
}

/** Never rejects: null on the web or when the store could not be reached (a later call retries). */
export function initPurchases() {
  return connect().catch(() => null);
}

/** Test hook: forget the configured store. */
export function resetPurchases() {
  ready = null;
}

function active(info: { entitlements?: { active?: Record<string, unknown> } } | undefined) {
  return Boolean(info?.entitlements?.active?.[ENTITLEMENT]);
}

export async function isSupporter() {
  const P = await initPurchases();
  if (!P) return false;
  try {
    return active((await withTimeout(P.getCustomerInfo(), "customer")).customerInfo);
  } catch {
    return false;
  }
}

async function requireStore() {
  const P = await connect();
  if (!P) throw new Error(NOT_NATIVE_MESSAGE);
  return P;
}

async function fetchPackages(P: PurchasesApi) {
  const offerings = await withTimeout(P.getOfferings(), "offerings");
  const offering = offerings.all?.["default"] ?? offerings.current;
  return offering?.availablePackages ?? [];
}

/** Loads the offering and confirms every tier's package is present with its store price string (product.priceString, already localized for the storefront). Throws (timeout, not native, or OPTIONS_UNAVAILABLE_MESSAGE) otherwise. */
export async function loadSupporterOptions(): Promise<Record<string, Pkg>> {
  const pkgs = await fetchPackages(await requireStore());
  const found: Record<string, Pkg> = {};
  for (const [tier, id] of Object.entries(TIER_PACKAGES)) {
    const pkg = pkgs.find((p) => p.identifier === id);
    if (!pkg || !pkg.product?.priceString) throw new Error(OPTIONS_UNAVAILABLE_MESSAGE);
    found[tier] = pkg;
  }
  return found;
}

/** 'done' on success, 'cancelled' when the store sheet was dismissed. Throws on other errors, including StoreTimeoutError. */
export async function buyTier(tier: string): Promise<"done" | "cancelled"> {
  const P = await requireStore();
  const pkg = (await fetchPackages(P)).find((p) => p.identifier === TIER_PACKAGES[tier]);
  if (!pkg) throw new Error(TIER_UNAVAILABLE_MESSAGE);
  const purchase = P.purchasePackage({ aPackage: pkg });
  try {
    await withTimeout(purchase, "purchase");
    return "done";
  } catch (e) {
    if (e instanceof StoreTimeoutError) {
      // The sheet may still be open; if it completes later, let the screen know.
      purchase.then(
        () => {
          if (typeof window !== "undefined")
            window.dispatchEvent(new CustomEvent(SUPPORTER_LATE_PURCHASE));
        },
        () => {},
      );
      throw e;
    }
    const err = e as { userCancelled?: boolean; code?: string | number };
    if (err?.userCancelled || String(err?.code) === "1" || err?.code === "PURCHASE_CANCELLED")
      return "cancelled";
    throw e;
  }
}

export async function restorePurchases() {
  const P = await connect();
  if (!P) return false;
  return active((await withTimeout(P.restorePurchases(), "restore")).customerInfo);
}
