import * as React from 'react';
import { Button, Heading, Section, Text } from '@react-email/components';
import { HivesShell, buttonStyle, codeStyle, headingStyle, textStyle } from './hives-brand';

export interface ActionEmailProps { siteName?: string; siteUrl?: string; recipient?: string; confirmationUrl?: string; token?: string; email?: string; newEmail?: string; oldEmail?: string }

/** Every other account email (sign in, reset, change of email, confirm it is you): same look, the code first, the button as the backup. */
export function makeActionEmail(heading: string, intro: string, buttonLabel: string) {
  return function ActionEmail({ confirmationUrl, token }: ActionEmailProps) {
    return (
      <HivesShell preview={heading + ' — HivesDaily'}>
        <Heading style={headingStyle}>{heading}</Heading>
        <Text style={textStyle}>{intro}</Text>
        {token ? <>
          <Text style={textStyle}>Type this code in HivesDaily. It works once.</Text>
          <Text style={codeStyle}>{token}</Text>
        </> : null}
        {confirmationUrl ? (
          <Section style={{ textAlign: 'center', margin: '20px 0' }}>
            <Button href={confirmationUrl} style={buttonStyle}>{buttonLabel}</Button>
          </Section>
        ) : null}
        <Text style={textStyle}>If you did not ask for this, you can ignore this email.</Text>
      </HivesShell>
    );
  };
}
