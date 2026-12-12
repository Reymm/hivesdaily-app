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
export type Mail = { to: string; subject: string; text: string; html: string };
export type EmailDeps = {
  /** A one-time sign-in code for this email, creating the account if the email is new (it then needs the code to open). */
  otp(email: string): Promise<{ code: string; userId: string; meta: Record<string, unknown> }>;
  setMeta(userId: string, meta: Record<string, unknown>): Promise<void>;
  send(mail: Mail): Promise<void>;
  now(): number;
};
export type EmailAnswer = { ok: true; sent?: boolean } | { ok: false; kind: 'bad-email' | 'too-many' | 'no-mailer' | 'server'; message: string };
export type AppMail = { name: string; lang: EmailLang; community: boolean };

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,253}\.[a-z]{2,}$/i;
const LANGS: EmailLang[] = ['en', 'fr', 'fr-vous', 'de', 'es'];
export const emailLang = (x: unknown, fallback: EmailLang): EmailLang => (LANGS as unknown[]).includes(x) ? x as EmailLang : fallback;

const W = {
  en: {
    codeSubject: '{code} is your {app} code', codeHi: 'Your {app} code', codeBody: 'Type this code in {app} to sign in. It works once. No password needed.',
    codeIgnore: 'If you did not ask for this, you can ignore this email. Nobody can sign in without the code.',
    welcomeSubject: 'Welcome to {app}', welcomeHi: 'Welcome to {app}',
    welcomeBody: 'Your account is ready. Your logs are kept safe in your private account and come back on any device when you sign in with this email.',
    welcomeHow: 'There is no password. Each time you sign in, we email you a code.', welcomePrivate: 'Private by default. No ads, no trackers.',
    byCommunity: 'Built by a member of the community.', byPeople: 'Built with the ones who live with this daily.',
    tooMany: 'Too many emails in a short time. Wait a minute and try again.', badEmail: 'Check the email address and try again.',
  },
  fr: {
    codeSubject: '{code} est ton code {app}', codeHi: 'Ton code {app}', codeBody: 'Écris ce code dans {app} pour te connecter. Il fonctionne une seule fois. Aucun mot de passe.',
    codeIgnore: 'Si tu n’as rien demandé, tu peux ignorer ce courriel. Personne ne peut se connecter sans le code.',
    welcomeSubject: 'Bienvenue dans {app}', welcomeHi: 'Bienvenue dans {app}',
    welcomeBody: 'Ton compte est prêt. Tes notes sont gardées dans ton compte privé et reviennent sur n’importe quel appareil quand tu te connectes avec ce courriel.',
    welcomeHow: 'Il n’y a pas de mot de passe. Chaque fois que tu te connectes, nous t’envoyons un code.', welcomePrivate: 'Privé par défaut. Aucune publicité, aucun traceur.',
    byCommunity: 'Créée par un membre de la communauté.', byPeople: 'Créée avec ceux qui vivent avec ça chaque jour.',
    tooMany: 'Trop de courriels en peu de temps. Attends une minute et réessaie.', badEmail: 'Vérifie l’adresse courriel et réessaie.',
  },
  'fr-vous': {
    codeSubject: '{code} est votre code {app}', codeHi: 'Votre code {app}', codeBody: 'Saisissez ce code dans {app} pour vous connecter. Il fonctionne une seule fois. Aucun mot de passe.',
    codeIgnore: 'Si vous n’avez rien demandé, vous pouvez ignorer cet e-mail. Personne ne peut se connecter sans le code.',
    welcomeSubject: 'Bienvenue dans {app}', welcomeHi: 'Bienvenue dans {app}',
    welcomeBody: 'Votre compte est prêt. Vos suivis sont gardés dans votre compte privé et reviennent sur n’importe quel appareil quand vous vous connectez avec cet e-mail.',
    welcomeHow: 'Il n’y a pas de mot de passe. À chaque connexion, nous vous envoyons un code.', welcomePrivate: 'Privé par défaut. Aucune publicité, aucun traceur.',
    byCommunity: 'Créée par un membre de la communauté.', byPeople: 'Créée avec celles et ceux qui vivent avec cela chaque jour.',
    tooMany: 'Trop d’e-mails en peu de temps. Attendez une minute et réessayez.', badEmail: 'Vérifiez l’adresse e-mail et réessayez.',
  },
  de: {
    codeSubject: '{code} ist dein {app}-Code', codeHi: 'Dein {app}-Code', codeBody: 'Gib diesen Code in {app} ein, um dich anzumelden. Er funktioniert einmal. Kein Passwort nötig.',
    codeIgnore: 'Wenn du das nicht angefordert hast, kannst du diese E-Mail ignorieren. Ohne den Code kann sich niemand anmelden.',
    welcomeSubject: 'Willkommen bei {app}', welcomeHi: 'Willkommen bei {app}',
    welcomeBody: 'Dein Konto ist bereit. Deine Einträge sind in deinem privaten Konto sicher und kommen auf jedem Gerät zurück, wenn du dich mit dieser E-Mail anmeldest.',
    welcomeHow: 'Es gibt kein Passwort. Bei jeder Anmeldung schicken wir dir einen Code.', welcomePrivate: 'Standardmäßig privat. Keine Werbung, keine Tracker.',
    byCommunity: 'Gebaut von einem Mitglied der Community.', byPeople: 'Gebaut mit denen, die täglich damit leben.',
    tooMany: 'Zu viele E-Mails in kurzer Zeit. Warte eine Minute und versuche es noch einmal.', badEmail: 'Prüfe die E-Mail-Adresse und versuche es noch einmal.',
  },
  es: {
    codeSubject: '{code} es tu código de {app}', codeHi: 'Tu código de {app}', codeBody: 'Escribe este código en {app} para entrar. Funciona una sola vez. Sin contraseña.',
    codeIgnore: 'Si no lo pediste, puedes ignorar este correo. Nadie puede entrar sin el código.',
    welcomeSubject: 'Te damos la bienvenida a {app}', welcomeHi: 'Te damos la bienvenida a {app}',
    welcomeBody: 'Tu cuenta está lista. Tus registros quedan protegidos en tu cuenta privada y vuelven en cualquier dispositivo cuando entras con este correo.',
    welcomeHow: 'No hay contraseña. Cada vez que entras, te enviamos un código por correo.', welcomePrivate: 'Privado por defecto. Sin anuncios, sin rastreadores.',
    byCommunity: 'Creada por un miembro de la comunidad.', byPeople: 'Creada con quienes viven con esto cada día.',
    tooMany: 'Demasiados correos en poco tiempo. Espera un minuto e inténtalo de nuevo.', badEmail: 'Revisa la dirección de correo e inténtalo de nuevo.',
  },
} as const;
type Words = typeof W.en;
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const words = (app: AppMail): Words => W[app.lang] as Words;

function page(title: string, parts: string[], big?: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f6f4ef;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2a2c">`
    + `<div style="max-width:480px;margin:0 auto;padding:32px 24px"><h1 style="font-size:20px;font-weight:600;margin:0 0 16px">${esc(title)}</h1>`
    + (big ? `<p style="font-size:34px;letter-spacing:6px;font-weight:700;margin:8px 0 20px;color:#1d6b66">${esc(big)}</p>` : '')
    + parts.map(p => `<p style="font-size:15px;line-height:1.5;margin:0 0 12px">${esc(p)}</p>`).join('') + `</div></body></html>`;
}

export function codeMail(app: AppMail, to: string, code: string): Mail {
  const w = words(app), v = { app: app.name, code };
  const lines = [fill(w.codeBody, v), fill(w.codeIgnore, v)];
  return { to, subject: fill(w.codeSubject, v), text: `${fill(w.codeHi, v)}: ${code}\n\n${lines.join('\n\n')}`, html: page(fill(w.codeHi, v), lines, code) };
}
export function welcomeMail(app: AppMail, to: string): Mail {
  const w = words(app), v = { app: app.name };
  const lines = [w.welcomeBody, w.welcomeHow, w.welcomePrivate, app.community ? w.byCommunity : w.byPeople].map(x => fill(x, v));
  return { to, subject: fill(w.welcomeSubject, v), text: `${fill(w.welcomeHi, v)}\n\n${lines.join('\n\n')}`, html: page(fill(w.welcomeHi, v), lines) };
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
  const { code, userId, meta } = await deps.otp(email);
  const gate = throttled(meta['fleet_code_sends'], deps.now());
  if (!gate.ok) return { ok: false, kind: 'too-many', message: w.tooMany };
  await deps.setMeta(userId, { ...meta, fleet_code_sends: gate.next });
  await deps.send(codeMail(app, email, code));
  return { ok: true, sent: true };
}

/** Once per account, right after its first sign in: the welcome email. Accounts older than a week only get marked. */
export async function sendWelcome(deps: Pick<EmailDeps, 'setMeta' | 'send' | 'now'>, app: AppMail, user: { id: string; email?: string | null; created_at?: string; app_metadata?: Record<string, unknown> }, mailerReady: boolean): Promise<EmailAnswer> {
  const meta = user.app_metadata ?? {};
  if (meta['fleet_welcomed'] || !user.email || user.email.endsWith('.invalid')) return { ok: true, sent: false };
  if (!mailerReady) return { ok: true, sent: false };
  const fresh = deps.now() - Date.parse(user.created_at ?? '') < 7 * 86400_000;
  await deps.setMeta(user.id, { ...meta, fleet_welcomed: deps.now() });
  if (!fresh) return { ok: true, sent: false };
  await deps.send(welcomeMail(app, user.email));
  return { ok: true, sent: true };
}

/** Resend, from the app's own verified address. Reads nothing but its two settings; the key never leaves the server. */
export function resendMailer(key: string, from: string, fetcher: typeof fetch = fetch) {
  return async (mail: Mail) => {
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
    });
    if (!res.ok) throw new Error(`mailer ${res.status}`);
  };
}

/** The backend admin calls this needs, from a supabase-js admin client. A new email gets an account it can only open with the code. */
type AdminAuth = {
  generateLink(p: { type: 'magiclink'; email: string } | { type: 'signup'; email: string; password: string }): Promise<{ data: { user: { id: string; app_metadata?: Record<string, unknown> } | null; properties?: { email_otp?: string } | null } | null; error: unknown }>;
  updateUserById(id: string, attrs: { app_metadata: Record<string, unknown> }): Promise<{ error: unknown }>;
};
export function adminEmailDeps(admin: AdminAuth, send: (m: Mail) => Promise<void>): EmailDeps {
  return {
    async otp(email) {
      let r = await admin.generateLink({ type: 'magiclink', email });
      if (r.error || !r.data?.properties?.email_otp) {
        // A new address: make its account with a long random password nobody knows. It opens only with the emailed code.
        const pw = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
        r = await admin.generateLink({ type: 'signup', email, password: pw });
      }
      const u = r.data?.user, code = r.data?.properties?.email_otp;
      if (r.error || !u || !code) throw r.error ?? new Error('No code');
      return { code, userId: u.id, meta: u.app_metadata ?? {} };
    },
    async setMeta(id, meta) { const { error } = await admin.updateUserById(id, { app_metadata: meta }); if (error) throw error; },
    send,
    now: () => Date.now(),
  };
}
