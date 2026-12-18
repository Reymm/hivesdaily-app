/**
 * The fleet's own sign-in email (owner decision, Dec 12: one account system). One email door for Sign up, Sign in and
 * Forgot password: the server makes a one-time sign-in code with the backend's admin API (generateLink sends no email)
 * and sends it from the app's own address through Resend, in the app's language, with the code as the main way in.
 * The default backend emails (link only on Lovable Cloud, "Confirm your signup" for a new address) are then never used.
 * Without a mailer (RESEND_API_KEY and FLEET_EMAIL_FROM not set) it answers kind 'no-mailer' and the app falls back
 * to the backend's own sign-in email, so nothing breaks before Muse sets it up.
 * The code itself is only ever put in the email: never returned, stored or logged here.
 * Shared word for word: src/lib/fleet-backup/email-code.ts and supabase/functions/_shared/fleet-backup/email-code.ts.
 */
export type EmailLang = 'en' | 'fr' | 'fr-vous' | 'de' | 'es';
export type EmailMode = 'signup' | 'signin' | 'reset';
export type Mail = { to: string; subject: string; text: string; html: string; /** Mailer idempotency key: one delivery per key. */ key?: string };
export type EmailDeps = {
  /** A one-time sign-in code for this email, creating the account if the email is new (it then needs the code to open). */
  otp(email: string): Promise<{ code: string; userId: string; meta: Record<string, unknown>; created?: boolean }>;
  /** Email and password sign up: a new account with this password and the link that confirms it, or 'taken'. */
  signupPassword?(email: string, password: string, redirectTo: string): Promise<{ link: string; userId: string; meta: Record<string, unknown> } | 'taken'>;
  setMeta(userId: string, meta: Record<string, unknown>): Promise<void>;
  send(mail: Mail): Promise<void>;
  now(): number;
};
export type EmailAnswer = { ok: true; sent?: boolean } | { ok: false; kind: 'bad-email' | 'too-many' | 'no-mailer' | 'server' | 'taken' | 'weak'; message: string };
export const PASSWORD_MIN = 8;
/** The app's own header for its emails. The logo is an opaque image (white baked in) at an absolute https address, so a dark-mode mail app cannot wash it out. */
export type MailBrand = { logo: { src: string; alt: string; width: number; height: number }; page: string; ink: string; accent: string };
/** about: what the app is for, one line, already in the reader's language; without it the welcome uses the shared line. */
/** welcome: this app sends its own welcome (once per account). Without it no welcome goes out, as before. */
export type AppMail = { name: string; lang: EmailLang; community: boolean; brand?: MailBrand; about?: string; welcome?: boolean; /** A line under Matt's name in the welcome, e.g. 'Helping Groups'. */ team?: string };

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,253}\.[a-z]{2,}$/i;
const LANGS: EmailLang[] = ['en', 'fr', 'fr-vous', 'de', 'es'];
export const emailLang = (x: unknown, fallback: EmailLang): EmailLang => (LANGS as unknown[]).includes(x) ? x as EmailLang : fallback;

const W = {
  en: {
    codeSubject: '{code} is your {app} code', codeHi: 'Your {app} code', codeBody: 'Type this code in {app} to sign in. It works once. No password needed.',
    codeIgnore: 'If you did not ask for this, you can ignore this email. Nobody can sign in without the code.',
    welcomeSubject: 'Welcome to {app}', welcomeHi: 'Welcome to {app}',
    welcomeBody: '{app} is a free daily check-in to help you keep track of how you are doing.',
    welcomeHow: 'A gentle first step: do today’s check-in. It takes about a minute.', welcomePrivate: 'Private by default. No ads, no trackers.',
    byCommunity: 'Built by a member of the community.', byPeople: 'Built with the ones who live with this daily.',
    welcomeBye: 'Take care,\nMatt', welcomeCodeLead: 'Your sign-in code is below. Type it in {app} to finish. It works once.', welcomeLinkLead: 'Press the button to confirm your email and open {app}.', welcomeLinkButton: 'Confirm and open {app}', taken: 'This email already has an account. Sign in instead.', weak: 'Use at least 8 characters for your password.',
    tooMany: 'Too many emails in a short time. Wait a minute and try again.', badEmail: 'Check the email address and try again.',
  },
  fr: {
    codeSubject: '{code} est ton code {app}', codeHi: 'Ton code {app}', codeBody: 'Écris ce code dans {app} pour te connecter. Il fonctionne une seule fois. Aucun mot de passe.',
    codeIgnore: 'Si tu n’as rien demandé, tu peux ignorer ce courriel. Personne ne peut se connecter sans le code.',
    welcomeSubject: 'Bienvenue dans {app}', welcomeHi: 'Bienvenue dans {app}',
    welcomeBody: '{app} est un suivi quotidien gratuit pour t’aider à noter comment tu vas.',
    welcomeHow: 'Un premier pas tout simple : fais le bilan d’aujourd’hui. Ça prend environ une minute.', welcomePrivate: 'Privé par défaut. Aucune publicité, aucun traceur.',
    byCommunity: 'Créée par un membre de la communauté.', byPeople: 'Créée avec ceux qui vivent avec ça chaque jour.',
    welcomeBye: 'Prends soin de toi,\nMatt', welcomeCodeLead: 'Ton code de connexion est ci-dessous. Écris-le dans {app} pour terminer. Il fonctionne une seule fois.', welcomeLinkLead: 'Appuie sur le bouton pour confirmer ton courriel et ouvrir {app}.', welcomeLinkButton: 'Confirmer et ouvrir {app}', taken: 'Ce courriel a déjà un compte. Connecte-toi plutôt.', weak: 'Utilise au moins 8 caractères pour ton mot de passe.',
    tooMany: 'Trop de courriels en peu de temps. Attends une minute et réessaie.', badEmail: 'Vérifie l’adresse courriel et réessaie.',
  },
  'fr-vous': {
    codeSubject: '{code} est votre code {app}', codeHi: 'Votre code {app}', codeBody: 'Saisissez ce code dans {app} pour vous connecter. Il fonctionne une seule fois. Aucun mot de passe.',
    codeIgnore: 'Si vous n’avez rien demandé, vous pouvez ignorer cet e-mail. Personne ne peut se connecter sans le code.',
    welcomeSubject: 'Bienvenue dans {app}', welcomeHi: 'Bienvenue dans {app}',
    welcomeBody: '{app} est un suivi quotidien gratuit pour vous aider à noter comment vous allez.',
    welcomeHow: 'Un premier pas tout simple : faites le bilan d’aujourd’hui. Cela prend environ une minute.', welcomePrivate: 'Privé par défaut. Aucune publicité, aucun traceur.',
    byCommunity: 'Créée par un membre de la communauté.', byPeople: 'Créée avec celles et ceux qui vivent avec cela chaque jour.',
    welcomeBye: 'Prenez soin de vous,\nMatt', welcomeCodeLead: 'Votre code de connexion est ci-dessous. Saisissez-le dans {app} pour terminer. Il fonctionne une seule fois.', welcomeLinkLead: 'Appuyez sur le bouton pour confirmer votre e-mail et ouvrir {app}.', welcomeLinkButton: 'Confirmer et ouvrir {app}', taken: 'Cet e-mail a déjà un compte. Connectez-vous plutôt.', weak: 'Utilisez au moins 8 caractères pour votre mot de passe.',
    tooMany: 'Trop d’e-mails en peu de temps. Attendez une minute et réessayez.', badEmail: 'Vérifiez l’adresse e-mail et réessayez.',
  },
  de: {
    codeSubject: '{code} ist dein {app}-Code', codeHi: 'Dein {app}-Code', codeBody: 'Gib diesen Code in {app} ein, um dich anzumelden. Er funktioniert einmal. Kein Passwort nötig.',
    codeIgnore: 'Wenn du das nicht angefordert hast, kannst du diese E-Mail ignorieren. Ohne den Code kann sich niemand anmelden.',
    welcomeSubject: 'Willkommen bei {app}', welcomeHi: 'Willkommen bei {app}',
    welcomeBody: '{app} ist ein kostenloser täglicher Check-in, der dir hilft, im Blick zu behalten, wie es dir geht.',
    welcomeHow: 'Ein sanfter erster Schritt: Mach den Check-in von heute. Er dauert etwa eine Minute.', welcomePrivate: 'Standardmäßig privat. Keine Werbung, keine Tracker.',
    byCommunity: 'Gebaut von einem Mitglied der Community.', byPeople: 'Gebaut mit denen, die täglich damit leben.',
    welcomeBye: 'Pass auf dich auf,\nMatt', welcomeCodeLead: 'Dein Anmeldecode steht unten. Gib ihn in {app} ein, um fertig zu werden. Er funktioniert einmal.', welcomeLinkLead: 'Tippe auf den Knopf, um deine E-Mail zu bestätigen und {app} zu öffnen.', welcomeLinkButton: 'Bestätigen und {app} öffnen', taken: 'Diese E-Mail hat schon ein Konto. Melde dich stattdessen an.', weak: 'Nutze mindestens 8 Zeichen für dein Passwort.',
    tooMany: 'Zu viele E-Mails in kurzer Zeit. Warte eine Minute und versuche es noch einmal.', badEmail: 'Prüfe die E-Mail-Adresse und versuche es noch einmal.',
  },
  es: {
    codeSubject: '{code} es tu código de {app}', codeHi: 'Tu código de {app}', codeBody: 'Escribe este código en {app} para entrar. Funciona una sola vez. Sin contraseña.',
    codeIgnore: 'Si no lo pediste, puedes ignorar este correo. Nadie puede entrar sin el código.',
    welcomeSubject: 'Te damos la bienvenida a {app}', welcomeHi: 'Te damos la bienvenida a {app}',
    welcomeBody: '{app} es un registro diario gratuito para ayudarte a seguir cómo te encuentras.',
    welcomeHow: 'Un primer paso sencillo: haz el registro de hoy. Lleva más o menos un minuto.', welcomePrivate: 'Privado por defecto. Sin anuncios, sin rastreadores.',
    byCommunity: 'Creada por un miembro de la comunidad.', byPeople: 'Creada con quienes viven con esto cada día.',
    welcomeBye: 'Cuídate,\nMatt', welcomeCodeLead: 'Tu código para entrar está abajo. Escríbelo en {app} para terminar. Funciona una sola vez.', welcomeLinkLead: 'Pulsa el botón para confirmar tu correo y abrir {app}.', welcomeLinkButton: 'Confirmar y abrir {app}', taken: 'Este correo ya tiene una cuenta. Mejor entra.', weak: 'Usa al menos 8 caracteres en tu contraseña.',
    tooMany: 'Demasiados correos en poco tiempo. Espera un minuto e inténtalo de nuevo.', badEmail: 'Revisa la dirección de correo e inténtalo de nuevo.',
  },
} as const;
type Words = typeof W.en;
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const words = (app: AppMail): Words => W[app.lang] as Words;

const PLAIN = { page: '#f6f4ef', ink: '#1f2a2c', accent: '#1d6b66' };
/** One layout for every email. With a brand: the app's logo on a white band, the app's own colours, and light-only colour scheme so dark mode leaves both alone. */
function page(title: string, parts: string[], big?: string, brand?: MailBrand, button?: { href: string; label: string }): string {
  const c = brand ?? PLAIN, logo = brand?.logo;
  const head = brand ? `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><style>:root{color-scheme:light only}</style></head>` : '';
  const top = logo ? `<div style="background:#ffffff;margin:0 0 24px"><img src="${esc(logo.src)}" alt="${esc(logo.alt)}" width="${logo.width}" height="${logo.height}" style="display:block;border:0;outline:none;width:${logo.width}px;max-width:100%;height:auto;background:#ffffff"></div>` : '';
  return `<!doctype html><html>${head}<body${brand ? ` bgcolor="${c.page}"` : ''} style="margin:0;background:${c.page};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:${c.ink}">`
    + `<div style="max-width:480px;margin:0 auto;padding:32px 24px${brand ? `;background:${c.page}` : ''}">${top}<h1 style="font-size:20px;font-weight:600;margin:0 0 16px${brand ? `;color:${c.ink}` : ''}">${esc(title)}</h1>`
    + (big ? `<p style="font-size:34px;letter-spacing:6px;font-weight:700;margin:8px 0 20px;color:${c.accent}">${esc(big)}</p>` : '')
    + (button ? `<p style="margin:8px 0 20px"><a href="${esc(button.href)}" style="display:inline-block;background:${c.accent};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 20px;border-radius:999px">${esc(button.label)}</a></p>` : '')
    + parts.map(p => `<p style="font-size:15px;line-height:1.5;margin:0 0 12px${brand ? `;color:${c.ink}` : ''}">${esc(p).replace(/\n/g, '<br>')}</p>`).join('') + `</div></body></html>`;
}

/** The words of each email, apart from its layout, so an app that renders its own templates says exactly the same thing. */
export function codeParts(app: AppMail, code: string): { subject: string; title: string; lines: string[] } {
  const w = words(app), v = { app: app.name, code };
  return { subject: fill(w.codeSubject, v), title: fill(w.codeHi, v), lines: [fill(w.codeBody, v), fill(w.codeIgnore, v)] };
}
export function welcomeParts(app: AppMail): { subject: string; title: string; lines: string[] } {
  const w = words(app), v = { app: app.name };
  // Short and warm: what the app is for (the app's own line where it gives one), one gentle first step, private by default, sign-off.
  return { subject: fill(w.welcomeSubject, v), title: fill(w.welcomeHi, v), lines: [app.about ?? w.welcomeBody, w.welcomeHow, w.welcomePrivate, app.team ? `${w.welcomeBye}\n${app.team}` : w.welcomeBye].map(x => fill(x, v)) };
}
export function codeMail(app: AppMail, to: string, code: string): Mail {
  const p = codeParts(app, code);
  return { to, subject: p.subject, text: `${p.title}: ${code}\n\n${p.lines.join('\n\n')}`, html: page(p.title, p.lines, code, app.brand) };
}
/**
 * The one welcome (Matt, 18 Dec 2026). For a new account it is also the email that finishes the sign up: with the
 * sign-in code (email code door) or with the confirm button (password door), so no second confirmation email goes out.
 * userId gives the idempotency key welcome-<id>: retries, double sign-ups and two tabs deliver it once.
 */
export function welcomeMail(app: AppMail, to: string, extra: { code?: string; link?: string; userId?: string } = {}): Mail {
  const p = welcomeParts(app), w = words(app), v = { app: app.name };
  const lead = extra.code ? fill(w.welcomeCodeLead, v) : extra.link ? fill(w.welcomeLinkLead, v) : '';
  const lines = lead ? [lead, ...p.lines] : p.lines;
  const button = extra.link && !extra.code ? { href: extra.link, label: fill(w.welcomeLinkButton, v) } : undefined;
  const text = `${p.title}\n\n${lead ? `${lead}\n\n${extra.code ?? extra.link}\n\n` : ''}${p.lines.join('\n\n')}`;
  return { to, subject: p.subject, text, html: page(p.title, lines, extra.code, app.brand, button), ...(extra.userId ? { key: `welcome-${extra.userId}` } : {}) };
}

/** At most one code email a minute and five an hour per address, so the door cannot be used to flood an inbox. */
export function throttled(sends: unknown, now: number): { ok: boolean; next: number[] } {
  const recent = (Array.isArray(sends) ? sends : []).filter((x): x is number => typeof x === 'number' && now - x < 3600_000);
  if (recent.some(x => now - x < 60_000) || recent.length >= 5) return { ok: false, next: recent };
  return { ok: true, next: [...recent, now] };
}

/** Sign up, Sign in and Forgot password all send the same one-time code: a new email gets its account, a known one opens. */
export async function sendEmailCode(deps: EmailDeps, app: AppMail, rawEmail: unknown, mailerReady: boolean): Promise<EmailAnswer> {
  const w = words(app);
  const email = String(rawEmail ?? '').trim().toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, kind: 'bad-email', message: w.badEmail };
  if (!mailerReady) return { ok: false, kind: 'no-mailer', message: 'no mailer' };
  const { code, userId, meta, created } = await deps.otp(email);
  const gate = throttled(meta['fleet_code_sends'], deps.now());
  if (!gate.ok) return { ok: false, kind: 'too-many', message: w.tooMany };
  // A brand-new account gets ONE email, the welcome with its code. Marked welcomed first, so nothing sends a second.
  const first = Boolean(created) && !meta['fleet_welcomed'] && Boolean(app.welcome);
  await deps.setMeta(userId, { ...meta, fleet_code_sends: gate.next, ...(first ? { fleet_welcomed: deps.now() } : {}) });
  await deps.send(first ? welcomeMail(app, email, { code, userId }) : codeMail(app, email, code));
  return { ok: true, sent: true };
}

/**
 * Email and password sign up through the app's own mailer: the account is made with the person's password and ONE email
 * goes out, the welcome with the button that confirms it (the backend's own "Confirm your signup" email is not used).
 * An address that already has an account gets nothing: kind 'taken'. The password is never stored, returned or logged here.
 */
export async function sendPasswordSignup(deps: EmailDeps, app: AppMail, rawEmail: unknown, rawPassword: unknown, redirectTo: string, mailerReady: boolean): Promise<EmailAnswer> {
  const w = words(app);
  const email = String(rawEmail ?? '').trim().toLowerCase(), password = typeof rawPassword === 'string' ? rawPassword : '';
  if (!EMAIL.test(email)) return { ok: false, kind: 'bad-email', message: w.badEmail };
  if (password.length < PASSWORD_MIN) return { ok: false, kind: 'weak', message: w.weak };
  if (!mailerReady || !deps.signupPassword || !app.welcome) return { ok: false, kind: 'no-mailer', message: 'no mailer' };
  const made = await deps.signupPassword(email, password, redirectTo);
  if (made === 'taken' || made.meta['fleet_welcomed']) return { ok: false, kind: 'taken', message: w.taken };
  await deps.setMeta(made.userId, { ...made.meta, fleet_code_sends: [deps.now()], fleet_welcomed: deps.now() });
  await deps.send(welcomeMail(app, email, { link: made.link, userId: made.userId }));
  return { ok: true, sent: true };
}

/** Once per account, right after its first sign in: the welcome email. Accounts older than a week only get marked. */
export async function sendWelcome(deps: Pick<EmailDeps, 'setMeta' | 'send' | 'now'>, app: AppMail, user: { id: string; email?: string | null; created_at?: string; app_metadata?: Record<string, unknown> }, mailerReady: boolean): Promise<EmailAnswer> {
  const meta = user.app_metadata ?? {};
  if (meta['fleet_welcomed'] || !user.email || user.email.endsWith('.invalid')) return { ok: true, sent: false };
  if (!mailerReady || !app.welcome) return { ok: true, sent: false };
  const fresh = deps.now() - Date.parse(user.created_at ?? '') < 7 * 86400_000;
  await deps.setMeta(user.id, { ...meta, fleet_welcomed: deps.now() });
  if (!fresh) return { ok: true, sent: false };
  await deps.send(welcomeMail(app, user.email, { userId: user.id }));
  return { ok: true, sent: true };
}

/** Resend, from the app's own verified address. Reads nothing but its two settings; the key never leaves the server. */
export function resendMailer(key: string, from: string, fetcher: typeof fetch = fetch) {
  return async (mail: Mail) => {
    const headers: Record<string, string> = { authorization: `Bearer ${key}`, 'content-type': 'application/json' };
    if (mail.key) headers['idempotency-key'] = mail.key;
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST', headers,
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
    });
    // 409 on a keyed email: that key was already delivered once. Never send it again.
    if (res.status === 409 && mail.key) return;
    if (!res.ok) throw new Error(`mailer ${res.status}`);
  };
}

/** The backend admin calls this needs, from a supabase-js admin client. A new email gets an account it can only open with the code. */
type AdminAuth = {
  generateLink(p: { type: 'magiclink'; email: string } | { type: 'signup'; email: string; password: string; options?: { redirectTo?: string } }): Promise<{ data: { user: { id: string; app_metadata?: Record<string, unknown> } | null; properties?: { verification_type?: string; email_otp?: string; action_link?: string } | null } | null; error: unknown }>;
  updateUserById(id: string, attrs: { app_metadata: Record<string, unknown> }): Promise<{ error: unknown }>;
};
export function adminEmailDeps(admin: AdminAuth, send: (m: Mail) => Promise<void>): EmailDeps {
  return {
    async otp(email) {
      let r = await admin.generateLink({ type: 'magiclink', email });
      // The backend turns a magic link for an unknown address into a sign up (verification_type 'signup'): that is a new account.
      const existed = !(r.error || !r.data?.properties?.email_otp) && r.data?.properties?.verification_type !== 'signup';
      if (r.error || !r.data?.properties?.email_otp) {
        // A new address: make its account with a long random password nobody knows. It opens only with the emailed code.
        const pw = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
        r = await admin.generateLink({ type: 'signup', email, password: pw });
      }
      const u = r.data?.user, code = r.data?.properties?.email_otp;
      if (r.error || !u || !code) throw r.error ?? new Error('No code');
      return { code, userId: u.id, meta: u.app_metadata ?? {}, created: !existed };
    },
    async signupPassword(email, password, redirectTo) {
      // No magic link probe here: the backend would make the account for an unknown address with a random password.
      // A sign up link for an address that already has an account is refused ('email_exists'), and that is 'taken'.
      const r = await admin.generateLink({ type: 'signup', email, password, options: { redirectTo } });
      const u = r.data?.user, link = r.data?.properties?.action_link;
      if (r.error || !u || !link) {
        const e = (r.error ?? {}) as { message?: unknown; code?: unknown };
        if (e.code === 'email_exists' || e.code === 'user_already_exists' || /already|registered|exists/i.test(String(e.message ?? ''))) return 'taken';
        throw r.error ?? new Error('No link');
      }
      return { link, userId: u.id, meta: u.app_metadata ?? {} };
    },
    async setMeta(id, meta) { const { error } = await admin.updateUserById(id, { app_metadata: meta }); if (error) throw error; },
    send,
    now: () => Date.now(),
  };
}
