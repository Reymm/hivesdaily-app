// HivesDaily launch parity with AERDaily (20 Dec 2026): research adults only with no age preselected, no dead sign in
// button on iPhone, ONE welcome email (the sign-up email) on ONE path, and the Supabase copies of the branded emails kept
// in step with the source, since HivesDaily has no Lovable project to send them.
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@react-email/render';
import { blankProfile } from '@/lib/aerd-store';
import { countryResearchAllowed } from '@/lib/aerd-countries';
import { EMAIL_TEMPLATES, EMAIL_SUBJECTS } from '@/lib/email-templates/registry';

const ROOT = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');

describe('research: adults only, nothing preselected', () => {
  it('a new profile has no age group, and only 18 or older with a country allows research', () => {
    const p = blankProfile();
    expect((p as { researchAgeBand?: string }).researchAgeBand).toBeUndefined();
    expect(countryResearchAllowed({ ...p, country: 'US' })).toBe(false);
    for (const b of ['under13', '13to14', '15', '16to17'] as const) expect(countryResearchAllowed({ country: 'US', researchAgeBand: b })).toBe(false);
    expect(countryResearchAllowed({ country: 'US', researchAgeBand: 'adult' })).toBe(true);
    expect(countryResearchAllowed({ country: '', researchAgeBand: 'adult' })).toBe(false);
  });
  it('the age picker starts on "Not selected"; both switches and the Home ask are gated on it', () => {
    const facts = read('src/components/aerd/country-facts.tsx');
    expect(facts).toContain("value={profile.researchAgeBand ?? ''}");
    expect(facts).toMatch(/<option value="">\{text\('Not selected'\)\}<\/option>/);
    const extras = read('src/components/aerd/extras.tsx');
    expect(extras).toContain('disabled={!store||(!allowed&&!r?.share)}');
    expect(extras).toContain('disabled={!store||(!allowed&&!r?.invite)}');
    expect(read('src/components/aerd/community-chart.tsx')).toContain('const canAsk = Boolean(store) && countryResearchAllowed(profile);');
  });
});

describe('sign in buttons: none that cannot finish', () => {
  it('iPhone lists no provider while Apple is not set up; Google on the web and Android; email always', () => {
    const a = read('src/components/aerd/fleet-backup-app.tsx');
    expect(a).toContain("const OAUTH: OAuthSetup = { web: ['google'], android: ['google'], ios: [] };");
    expect(a).toContain("const APP_ID = 'com.hivesdaily.app';");
  });
});

describe('ONE welcome email', () => {
  it('the sign-up email is the welcome, and no other welcome template or sender exists', () => {
    expect(EMAIL_SUBJECTS['signup']).toBe('Welcome to HivesDaily — your sign-in code');
    const others = Object.entries(EMAIL_SUBJECTS).filter(([k, v]) => k !== 'signup' && /welcome/i.test(v));
    expect(others).toEqual([]);
    // Dec 24 (Matt): exactly one welcome per new account. An email sign up's welcome is its sign-up email (above); an
    // account made with Google or Apple gets the one 'welcome' app email instead, decided only in src/lib/fleet-welcome.ts.
    expect(existsSync(join(ROOT, 'src/lib/email-templates/welcome.tsx'))).toBe(true);
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
    const src = walk(join(ROOT, 'src')).filter(f => /\.tsx?$/.test(f) && !f.includes(join('src', 'test')));
    expect(src.filter(f => /sendWelcome|welcomeMail|fleet_welcomed/.test(readFileSync(f, 'utf8'))).map(f => f.slice(ROOT.length + 1))).toEqual(['src/lib/fleet-welcome.ts']);
  });
  it('the Supabase copies in docs/supabase-email-templates match the source templates exactly', async () => {
    const files: Record<string, string> = { signup: 'confirm-signup', invite: 'invite-user', magiclink: 'magic-link', email_change: 'change-email-address', recovery: 'reset-password', reauthentication: 'reauthentication' };
    const props = { siteName: 'HivesDaily', siteUrl: '{{ .SiteURL }}', recipient: '{{ .Email }}', confirmationUrl: '{{ .ConfirmationURL }}', token: '{{ .Token }}', email: '{{ .Email }}', newEmail: '{{ .NewEmail }}' };
    for (const [type, name] of Object.entries(files)) {
      const html = await render(React.createElement(EMAIL_TEMPLATES[type]!, type === 'reauthentication' ? { ...props, confirmationUrl: undefined } : props));
      expect(read(`docs/supabase-email-templates/${name}.html`), name).toBe(html);
      expect(html).toContain('{{ .Token }}');
      expect(html).toContain('never sold');
    }
  });
});
