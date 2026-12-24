/**
 * The fleet's ONE welcome email, as in AERDaily: every new account gets it once, after its first sign in, however it was
 * made (email, Google or Apple). The sign-up email only confirms the address (code and button), so the two never repeat
 * each other. Pure: no imports.
 * Once: the account is marked (app_metadata.fleet_welcomed) before sending, and the send carries the idempotency key
 * welcome-<account id>, so a retry, a second device or a re-login never sends a second. A failed send takes the mark
 * back, so the next sign in tries again. An account older than a week is only marked. Nothing is marked while the
 * mailer is not set up (no Lovable email key), so the welcome still goes out once it is.
 */
export type WelcomeUser = { id: string; email?: string | null; created_at?: string; app_metadata?: Record<string, unknown> };
export type WelcomeDeps = {
  setMeta(userId: string, meta: Record<string, unknown>): Promise<void>;
  send(to: string, idempotencyKey: string): Promise<void>;
  now(): number;
};
export type WelcomeAnswer = { ok: true; sent: boolean; why?: 'not-ready' | 'done' | 'no-email' | 'old-account' };
export const WELCOME_FRESH_MS = 7 * 86400_000;
export const welcomeKey = (userId: string) => `welcome-${userId}`;

export function welcomeDecision(user: WelcomeUser, now: number): { act: 'send' | 'mark' | 'skip'; why?: 'done' | 'no-email' | 'old-account' } {
  if ((user.app_metadata ?? {})['fleet_welcomed']) return { act: 'skip', why: 'done' };
  if (!user.email || user.email.endsWith('.invalid')) return { act: 'skip', why: 'no-email' };
  if (!(now - Date.parse(user.created_at ?? '') < WELCOME_FRESH_MS)) return { act: 'mark', why: 'old-account' };
  return { act: 'send' };
}

export async function runWelcome(deps: WelcomeDeps, user: WelcomeUser, ready: boolean): Promise<WelcomeAnswer> {
  if (!ready) return { ok: true, sent: false, why: 'not-ready' };
  const d = welcomeDecision(user, deps.now());
  if (d.act === 'skip') return { ok: true, sent: false, ...(d.why ? { why: d.why } : {}) };
  const before = user.app_metadata ?? {};
  await deps.setMeta(user.id, { ...before, fleet_welcomed: deps.now() });
  if (d.act === 'mark') return { ok: true, sent: false, ...(d.why ? { why: d.why } : {}) };
  try { await deps.send(user.email!, welcomeKey(user.id)); }
  // null, not a missing key: the backend merges app_metadata, so only null takes the mark away again.
  catch (e) { await deps.setMeta(user.id, { ...before, fleet_welcomed: null }).catch(() => null); throw e; }
  return { ok: true, sent: true };
}
