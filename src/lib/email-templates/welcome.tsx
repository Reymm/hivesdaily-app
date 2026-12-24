import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { HIVES, HivesShell } from "./hives-brand";
import type { TemplateEntry } from "./registry";

/** The welcome's words: short, the same voice as the sign-up email (signup.tsx), without the code. Signed Matt by the shell. */
export const WELCOME_SUBJECT = "Welcome to HivesDaily";
export const WELCOME_LINES = [
  "Hello, and welcome. HivesDaily is a free daily check-in to help you keep track of your hives, itch, sleep and swelling, in your own words, ready for your appointment.",
  "A gentle first step: do today’s check-in. It takes about a minute.",
  "Private by default. No ads, no trackers. Your data is never sold.",
];

const headingStyle = {
  color: HIVES.ink,
  fontSize: "22px",
  lineHeight: "30px",
  margin: "24px 0 12px",
};
const textStyle = { color: HIVES.ink, fontSize: "15px", lineHeight: "23px", margin: "0 0 12px" };

/**
 * The welcome app email, once per account, for an account made with Google or Apple (an email sign up's welcome is
 * its sign-up email, signup.tsx). Sent only through Lovable's email service (src/lib/welcome-email.server.ts).
 * One welcome per account: src/lib/fleet-welcome.ts.
 */
export function WelcomeEmail() {
  return (
    <HivesShell preview={WELCOME_LINES[0]!}>
      <Heading style={headingStyle}>Welcome to HivesDaily</Heading>
      {WELCOME_LINES.map((line) => (
        <Text key={line} style={textStyle}>
          {line}
        </Text>
      ))}
    </HivesShell>
  );
}

export const template = {
  component: WelcomeEmail,
  subject: WELCOME_SUBJECT,
  displayName: "Welcome",
  previewData: {},
} satisfies TemplateEntry;
