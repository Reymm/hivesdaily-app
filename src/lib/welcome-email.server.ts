/**
 * The welcome action on the account route (/api/public/backup-code, action 'welcome'), as in AERDaily: the person's own
 * sign-in token says who they are, and the welcome goes out once per account as the registered 'welcome' app email,
 * through Lovable's email service only (LOVABLE_API_KEY, server side). Without that key nothing is sent or marked.
 * Server only.
 */
import { runWelcome, type WelcomeAnswer } from "@/lib/fleet-welcome";

export async function welcomeAction(authorization: string | null): Promise<{
  status: number;
  body: WelcomeAnswer | { ok: false; kind: "server"; message: string };
}> {
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token || token.split(".").length !== 3)
    return { status: 401, body: { ok: false, kind: "server", message: "Not signed in." } };
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user)
      return { status: 401, body: { ok: false, kind: "server", message: "Not signed in." } };
    const deps = {
      now: () => Date.now(),
      async setMeta(id: string, meta: Record<string, unknown>) {
        const { error: e } = await supabaseAdmin.auth.admin.updateUserById(id, {
          app_metadata: meta,
        });
        if (e) throw e;
      },
      async send(to: string, idempotencyKey: string) {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        const r = await sendTemplateEmail("welcome", to, { idempotencyKey });
        if (!r.sent) console.warn("welcome email not sent:", r.reason);
      },
    };
    return {
      status: 200,
      body: await runWelcome(deps, data.user, Boolean(process.env["LOVABLE_API_KEY"])),
    };
  } catch (e) {
    console.error("welcome", e instanceof Error ? e.message : "failed");
    return { status: 200, body: { ok: true, sent: false } };
  }
}
