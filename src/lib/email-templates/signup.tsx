import * as React from 'react';
import { Button, Heading, Section, Text } from '@react-email/components';
import { HivesShell, buttonStyle, codeStyle, headingStyle, textStyle } from './hives-brand';

export interface SignupEmailProps { siteName: string; siteUrl: string; recipient: string; confirmationUrl: string; token?: string }

/**
 * The sign-up email: it confirms the address, the typed code first and the button as the backup. The welcome is its own
 * email (welcome.tsx), once per account, after the first sign in.
 */
export const SignupEmail = ({ confirmationUrl, token }: SignupEmailProps) => (
  <HivesShell preview="Confirm your email. Your HivesDaily code is inside.">
    <Heading style={headingStyle}>Confirm your email</Heading>
    {token ? <>
      <Text style={textStyle}>Type this code in HivesDaily to finish signing up. It works once.</Text>
      <Text style={codeStyle}>{token}</Text>
      <Text style={textStyle}>Or use the button:</Text>
    </> : <Text style={textStyle}>Press the button to confirm your email and open HivesDaily.</Text>}
    <Section style={{ textAlign: 'center', margin: '20px 0' }}>
      <Button href={confirmationUrl} style={buttonStyle}>Confirm and open HivesDaily</Button>
    </Section>
    <Text style={textStyle}>If you did not sign up for HivesDaily, you can ignore this email. Nobody can sign in without the code.</Text>
  </HivesShell>
);

export default SignupEmail;
