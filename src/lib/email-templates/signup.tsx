import * as React from 'react';
import { Button, Heading, Section, Text } from '@react-email/components';
import { HivesShell, buttonStyle, codeStyle, headingStyle, textStyle } from './hives-brand';

export interface SignupEmailProps { siteName: string; siteUrl: string; recipient: string; confirmationUrl: string; token?: string }

/**
 * The ONE email a new HivesDaily account gets: the welcome and the way in together (the typed code first, the button as
 * the backup). No second welcome is sent from anywhere else.
 */
export const SignupEmail = ({ confirmationUrl, token }: SignupEmailProps) => (
  <HivesShell preview="Welcome to HivesDaily. Your sign-in code is inside.">
    <Heading style={headingStyle}>Welcome to HivesDaily</Heading>
    <Text style={textStyle}>Hello, and welcome. HivesDaily is a free daily check-in to help you keep track of your hives, itch, sleep and swelling, in your own words, ready for your appointment.</Text>
    {token ? <>
      <Text style={textStyle}>Type this code in HivesDaily to finish signing up. It works once.</Text>
      <Text style={codeStyle}>{token}</Text>
      <Text style={textStyle}>Or use the button:</Text>
    </> : <Text style={textStyle}>Press the button to confirm your email and open HivesDaily.</Text>}
    <Section style={{ textAlign: 'center', margin: '20px 0' }}>
      <Button href={confirmationUrl} style={buttonStyle}>Confirm and open HivesDaily</Button>
    </Section>
    <Text style={textStyle}>A gentle first step: do today’s check-in. It takes about a minute.</Text>
    <Text style={textStyle}>If you did not sign up for HivesDaily, you can ignore this email. Nobody can sign in without the code.</Text>
  </HivesShell>
);

export default SignupEmail;
