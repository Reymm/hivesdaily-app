import * as React from 'react';
import { createAuthEmailHandler } from '@lovable.dev/email-js';
import { createFileRoute } from '@tanstack/react-router';
import { EMAIL_TEMPLATES, EMAIL_SUBJECTS } from '@/lib/email-templates/registry';
import { HIVES } from '@/lib/email-templates/hives-brand';

// HivesDaily's account emails go through Lovable's email service only (the same route as AERDaily and BroncDaily).
const SITE_NAME = 'HivesDaily';
const SENDER_DOMAIN = 'notify.hivesdaily.com';
const SITE_URL = 'https://hivesdaily.com';

function renderFor(type: string) {
  return (data: Record<string, string | undefined>) =>
    React.createElement(EMAIL_TEMPLATES[type]!, {
      siteName: SITE_NAME,
      siteUrl: SITE_URL,
      recipient: data['email'],
      confirmationUrl: data['url'],
      token: data['token'],
      email: data['email'],
      newEmail: data['new_email'],
      oldEmail: data['old_email'],
    });
}
const as = (type: string) => (data: unknown) => ({ subject: EMAIL_SUBJECTS[type]!, element: renderFor(type)(data as Record<string, string | undefined>) });

export const Route = createFileRoute('/lovable/email/auth/webhook')({
  server: {
    handlers: {
      POST: ({ request }) => {
        const handler = createAuthEmailHandler({
          apiKey: process.env['LOVABLE_API_KEY']!,
          from: { name: HIVES.fromName, address: HIVES.fromAddress },
          senderDomain: SENDER_DOMAIN,
          sendUrl: process.env['LOVABLE_SEND_URL'],
          emails: {
            signup: as('signup'),
            invite: as('invite'),
            magiclink: as('magiclink'),
            recovery: as('recovery'),
            email_change: as('email_change'),
            reauthentication: as('reauthentication'),
          },
        });
        return handler(request);
      },
    },
  },
});
