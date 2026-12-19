import * as React from 'react';
import { Body, Container, Head, Html, Img, Preview, Section, Text } from '@react-email/components';

/**
 * HivesDaily's email look, the same pattern as BroncDaily and AERDaily: the small HivesDaily lockup
 * (public/hivesdaily-email-logo.png, made from public/hivesdaily-logo-full.png on white, never redrawn) at an
 * absolute https address, and the app's own colours. Sent through Lovable's email service only.
 */
export const HIVES = {
  name: 'HivesDaily',
  fromName: 'Hives Daily',
  fromAddress: 'hello@hivesdaily.com',
  logo: 'https://hivesdaily.com/hivesdaily-email-logo.png',
  page: '#fefcfa',
  ink: '#3a2a1f',
  accent: '#ac5800',
  muted: '#6b5a4e',
};

export function HivesShell({ preview, children }: { preview: string; children: React.ReactNode }) {
  return (
    <Html lang="en" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light only" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: HIVES.page, fontFamily: 'Arial, sans-serif', margin: 0, padding: '24px 12px' }}>
        <Container style={{ backgroundColor: '#ffffff', border: '1px solid #efe2d6', borderRadius: '16px', margin: '0 auto', maxWidth: '520px', padding: '28px 28px 24px' }}>
          <Section style={{ textAlign: 'center' }}>
            <Img src={HIVES.logo} alt="HivesDaily" width="140" height="48" style={{ margin: '0 auto', backgroundColor: '#ffffff' }} />
          </Section>
          {children}
          <Text style={{ color: HIVES.muted, fontSize: '13px', lineHeight: '20px', margin: '24px 0 0' }}>
            Take care,
            <br />
            Matt
            <br />
            Helping Groups
          </Text>
          <Text style={{ color: HIVES.muted, fontSize: '12px', lineHeight: '18px', margin: '16px 0 0' }}>
            HivesDaily — a free daily check-in for people living with chronic hives. Private by default. No ads, no trackers. Your data is never sold.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export const headingStyle: React.CSSProperties = { color: HIVES.ink, fontSize: '24px', lineHeight: '32px', margin: '20px 0 8px', textAlign: 'center' };
export const textStyle: React.CSSProperties = { color: HIVES.ink, fontSize: '16px', lineHeight: '24px', margin: '8px 0' };
export const codeStyle: React.CSSProperties = { color: HIVES.accent, fontSize: '34px', fontWeight: 'bold', letterSpacing: '6px', lineHeight: '42px', margin: '12px 0', textAlign: 'center' };
export const buttonStyle: React.CSSProperties = { backgroundColor: HIVES.accent, borderRadius: '999px', color: '#ffffff', display: 'inline-block', fontSize: '16px', fontWeight: 'bold', padding: '14px 28px', textDecoration: 'none' };
