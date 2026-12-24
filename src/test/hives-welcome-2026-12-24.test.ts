/**
 * Dec 24 (Matt): exactly ONE branded welcome per new HivesDaily account, through Lovable's email only.
 * Email sign up: its sign-up email is the welcome. Google or Apple: the 'welcome' app email, once.
 */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runWelcome, type WelcomeUser } from "@/lib/fleet-welcome";
import { TEMPLATES } from "@/lib/email-templates/registry";

const ROOT = join(__dirname, "..", "..");
const read = (f: string) => readFileSync(join(ROOT, f), "utf8");
const flat = (f: string) => read(f).replace(/\s+/g, " ").replace(/"/g, "'");
const NOW = Date.parse("2026-12-24T12:00:00Z");
const user = (over: Partial<WelcomeUser> = {}): WelcomeUser => ({
  id: "u1",
  email: "a@b.test",
  created_at: "2026-12-24T11:59:00Z",
  app_metadata: { provider: "google" },
  ...over,
});
const deps = () => ({
  now: () => NOW,
  setMeta: vi.fn(async () => {}),
  send: vi.fn(async () => {}),
});

describe("one welcome per HivesDaily account", () => {
  it("Google or Apple: once, keyed per account; a re-login sends nothing more", async () => {
    const d = deps();
    expect(await runWelcome(d, user(), true)).toEqual({ ok: true, sent: true });
    expect(d.send).toHaveBeenCalledWith("a@b.test", "welcome-u1");
    const again = deps();
    expect(
      (
        await runWelcome(
          again,
          user({ app_metadata: { provider: "google", fleet_welcomed: NOW } }),
          true,
        )
      ).sent,
    ).toBe(false);
    expect(again.send).not.toHaveBeenCalled();
  });
  it("email sign up: only marked, its sign-up email was the welcome", async () => {
    const d = deps();
    expect(await runWelcome(d, user({ app_metadata: { provider: "email" } }), true)).toEqual({
      ok: true,
      sent: false,
      why: "email-sign-up",
    });
    expect(d.send).not.toHaveBeenCalled();
  });
  it("no Lovable email key on the server: nothing sent, nothing marked", async () => {
    const d = deps();
    expect((await runWelcome(d, user(), false)).why).toBe("not-ready");
    expect(d.setMeta).not.toHaveBeenCalled();
  });
});

describe("the HivesDaily welcome email", () => {
  it("renders with the HivesDaily logo and colours, short, signed just Matt", async () => {
    const { render } = await import("@react-email/render");
    const React = await import("react");
    const t = TEMPLATES["welcome"]!;
    expect(t.subject).toBe("Welcome to HivesDaily");
    const html = await render(React.createElement(t.component, t.previewData));
    expect(html).toContain("https://hivesdaily.com/hivesdaily-email-logo.png");
    expect(html).toContain("#3a2a1f");
    expect(html).toContain("Welcome to HivesDaily");
    expect(html).toMatch(/Take care,<br\/?>Matt/);
    expect(html).not.toMatch(/Helping Groups|Rey\b|Dr\./);
    expect(html).not.toMatch(/\b\d{6}\b/);
  });
});

describe("wiring: Lovable email only", () => {
  it("sends the registered template from the HivesDaily sender, keyed per account", () => {
    expect(flat("src/lib/welcome-email.server.ts")).toContain(
      "sendTemplateEmail('welcome', to, { idempotencyKey })",
    );
    const send = flat("src/lib/email-templates/send-email.ts");
    expect(send).toContain("from '@lovable.dev/email-js'");
    expect(send).toContain("const SENDER_DOMAIN = 'notify.hivesdaily.com'");
    for (const f of [
      "src/lib/welcome-email.server.ts",
      "src/lib/email-templates/send-email.ts",
      "src/routes/api/public/backup-code.ts",
    ])
      for (const m of ["api.re" + "send", "bre" + "vo", "smtp", "send" + "grid"])
        expect(read(f).toLowerCase(), f).not.toContain(m);
  });
  it("the account route answers welcome before anything else, and sign in asks for it without waiting", () => {
    expect(flat("src/routes/api/public/backup-code.ts")).toContain(
      "await import('@/lib/welcome-email.server')",
    );
    expect(flat("src/lib/fleet-backup/ui.tsx")).toContain(
      "if (token) void app.origin().then(origin => welcomeCall(origin, token)).catch(() => null);",
    );
  });
});
