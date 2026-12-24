import type * as React from 'react';
import { SignupEmail } from './signup';
import { makeActionEmail } from './action-email';
import { template as welcomeTemplate } from './welcome';

/** HivesDaily's auth email templates, rendered by src/routes/lovable/email/auth/webhook.ts (Lovable's email service). */
export const EMAIL_TEMPLATES: Record<string, React.ComponentType<Record<string, string | undefined>>> = {
  signup: SignupEmail as never,
  magiclink: makeActionEmail('Your HivesDaily sign-in code', 'Hello again. Sign in to HivesDaily with the code below. No password needed.', 'Sign in to HivesDaily') as never,
  invite: makeActionEmail('You are invited to HivesDaily', 'Hello, and welcome. You have been invited to HivesDaily, a free daily check-in for people living with chronic hives.', 'Accept the invitation') as never,
  recovery: makeActionEmail('Reset your HivesDaily password', 'Hello. Use the code or the button below to choose a new password for your HivesDaily account.', 'Reset my password') as never,
  email_change: makeActionEmail('Confirm your new email', 'Hello. Please confirm this new email address for your HivesDaily account.', 'Confirm new email') as never,
  reauthentication: makeActionEmail('Confirm it is you', 'Hello. Enter the code below in HivesDaily to confirm it is you.', 'Confirm') as never,
};

export const EMAIL_SUBJECTS: Record<string, string> = {
  signup: 'Welcome to HivesDaily — your sign-in code',
  magiclink: 'Your HivesDaily sign-in code',
  invite: 'You are invited to HivesDaily',
  recovery: 'Reset your HivesDaily password',
  email_change: 'Confirm your new HivesDaily email',
  reauthentication: 'Your HivesDaily confirmation code',
};

/** A Lovable app email (transactional): its React component, subject and preview data. */
export interface TemplateEntry {
  component: React.ComponentType<any>;
  subject: string | ((data: Record<string, any>) => string);
  displayName?: string;
  previewData?: Record<string, any>;
  /** Fixed recipient: overrides the caller's recipient when set. */
  to?: string;
}

/**
 * HivesDaily's one app email, 'welcome', for an account made with Google or Apple. An email sign up's welcome is its
 * sign-up email (signup above), so every new account gets exactly one welcome (src/lib/fleet-welcome.ts).
 * Sent by src/lib/email-templates/send-email.ts; listed for Lovable by src/routes/lovable/email/transactional/preview.ts.
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  welcome: welcomeTemplate,
};
