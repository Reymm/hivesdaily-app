import type { MailBrand } from '@/lib/fleet-backup/email-code';

/** HivesDaily's email look: the small HivesDaily lockup (public/hivesdaily-email-logo.png, made from public/hivesdaily-logo-full.png on white, never redrawn) and the app's own colours. */
export const HIVES_MAIL_BRAND: MailBrand = {
  logo: { src: 'https://hivesdaily.com/hivesdaily-email-logo.png', alt: 'HivesDaily', width: 140, height: 48 },
  page: '#fefcfa',
  ink: '#3a2a1f',
  accent: '#ac5800',
};
