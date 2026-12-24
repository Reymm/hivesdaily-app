/**
 * The fleet's ONE welcome email: once per account, sent only through Lovable's own email service (no other mailer,
 * no outside mail key). Pure: no imports, no server or Deno APIs, so the app server and the backend function share it
 * word for word (a test checks the copies are identical).
 *
 * Who gets it here:
 * - An account made with email (password sign up or emailed code) already got the welcome: its branded sign-up email
 *   IS the welcome (the fleet's "one welcome" rule). Here it is only marked, so it never gets a second.
 * - An account made with Google or Apple got no email at all, so it gets the welcome app email here, once.
 * Once: the account is marked (app_metadata.fleet_welcomed) before sending and the send carries the idempotency key
 * welcome-<account id>, so a retry, a second device or a re-login never sends a second. A failed send takes the mark
 * back, so the next sign in tries again. Accounts older than a week are only marked. Nothing is marked while the
 * mailer is not set up (no Lovable email key on the server), so the welcome still goes out once it is.
 */
export type WelcomeUser = {
  id: string;
  email?: string | null;
  created_at?: string;
  app_metadata?: Record<string, unknown>;
};
export type WelcomeDeps = {
  setMeta(userId: string, meta: Record<string, unknown>): Promise<void>;
  send(to: string, idempotencyKey: string): Promise<void>;
  now(): number;
};
export type WelcomeAnswer = {
  ok: true;
  sent: boolean;
  why?: "not-ready" | "done" | "no-email" | "email-sign-up" | "old-account";
};
export type WelcomeBrand = {
  logo: { src: string; alt: string; width: number; height: number };
  page: string;
  ink: string;
  accent: string;
};

export const WELCOME_FRESH_MS = 7 * 86400_000;
export const welcomeKey = (userId: string) => `welcome-${userId}`;

/** How the account was made: 'email' for password or emailed code, else the provider (google, apple). */
export function signUpMethod(user: WelcomeUser): string {
  const p = (user.app_metadata ?? {})["provider"];
  return typeof p === "string" && p ? p : "email";
}

/** What to do for this account now: send the welcome, only mark it, or nothing. */
export function welcomeDecision(
  user: WelcomeUser,
  now: number,
): { act: "send" | "mark" | "skip"; why?: WelcomeAnswer["why"] } {
  const meta = user.app_metadata ?? {};
  if (meta["fleet_welcomed"]) return { act: "skip", why: "done" };
  if (!user.email || user.email.endsWith(".invalid")) return { act: "skip", why: "no-email" };
  if (signUpMethod(user) === "email") return { act: "mark", why: "email-sign-up" };
  if (!(now - Date.parse(user.created_at ?? "") < WELCOME_FRESH_MS))
    return { act: "mark", why: "old-account" };
  return { act: "send" };
}

export async function runWelcome(
  deps: WelcomeDeps,
  user: WelcomeUser,
  ready: boolean,
): Promise<WelcomeAnswer> {
  if (!ready) return { ok: true, sent: false, why: "not-ready" };
  const d = welcomeDecision(user, deps.now());
  if (d.act === "skip") return { ok: true, sent: false, ...(d.why ? { why: d.why } : {}) };
  const before = user.app_metadata ?? {};
  await deps.setMeta(user.id, { ...before, fleet_welcomed: deps.now() });
  if (d.act === "mark") return { ok: true, sent: false, ...(d.why ? { why: d.why } : {}) };
  try {
    await deps.send(user.email!, welcomeKey(user.id));
  } catch (e) {
    await deps.setMeta(user.id, before).catch(() => null);
    throw e;
  }
  return { ok: true, sent: true };
}

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/** The welcome as plain HTML (light only, the app's own logo and colours), for a sender that does not render React. */
export function welcomeHtml(title: string, lines: string[], brand: WelcomeBrand): string {
  const b = brand;
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"></head>' +
    `<body style="margin:0;background:#ffffff;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:${b.ink}">` +
    `<div style="max-width:480px;margin:0 auto;padding:32px 24px;background:#ffffff">` +
    `<img src="${esc(b.logo.src)}" alt="${esc(b.logo.alt)}" width="${b.logo.width}" height="${b.logo.height}" style="display:block;border:0;width:${b.logo.width}px;height:${b.logo.height}px;margin:0 0 24px">` +
    `<h1 style="font-size:20px;font-weight:600;margin:0 0 16px;color:${b.ink}">${esc(title)}</h1>` +
    lines
      .map(
        (l) =>
          `<p style="font-size:15px;line-height:1.5;margin:0 0 12px;color:${b.ink}">${esc(l).replace(/\n/g, "<br>")}</p>`,
      )
      .join("") +
    "</div></body></html>"
  );
}
export const welcomeText = (title: string, lines: string[]) => `${title}\n\n${lines.join("\n\n")}`;
