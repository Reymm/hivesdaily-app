import * as React from 'react';
import { render } from '@react-email/render';
import { createFileRoute } from '@tanstack/react-router';
import { EMAIL_TEMPLATES } from '@/lib/email-templates/registry';

const SAMPLE = {
  siteName: 'HivesDaily',
  siteUrl: 'https://hivesdaily.com',
  recipient: 'person@example.com',
  confirmationUrl: 'https://hivesdaily.com',
  token: '123456',
  email: 'person@example.com',
  newEmail: 'person@example.com',
  oldEmail: 'person@example.com',
};

export const Route = createFileRoute('/lovable/email/auth/preview')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env['LOVABLE_API_KEY'];
        if (!apiKey) return Response.json({ error: 'Server configuration error' }, { status: 500 });
        const authHeader = request.headers.get('Authorization');
        if (!authHeader || authHeader !== 'Bearer ' + apiKey) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }
        let type: string;
        try {
          const body = await request.json() as { type?: unknown };
          type = String(body.type ?? '');
        } catch {
          return Response.json({ error: 'Invalid JSON in request body' }, { status: 400 });
        }
        const EmailTemplate = EMAIL_TEMPLATES[type];
        if (!EmailTemplate) return Response.json({ error: 'Unknown email type: ' + type }, { status: 400 });
        const html = await render(React.createElement(EmailTemplate, SAMPLE));
        return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      },
    },
  },
});
