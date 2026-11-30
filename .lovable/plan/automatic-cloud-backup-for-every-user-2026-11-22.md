# Automatic cloud backup for every user

## Is anonymous sign-in available?
Yes, but it is switched off today. It is one setting I can turn on (no new service, no cost). Nothing else in the backend changes: the existing private backup table already lets each account see only its own copy, and anonymous accounts count as signed-in users for it.

## What changes
1. After setup finishes, the app quietly creates an anonymous account and backs up right away. Existing users with no account get one the next time they open the app. Users who already signed in keep their account.
2. Saving stays instant on the phone; the cloud copy updates about 2 seconds after each change (same as now).
3. Settings: a status line, "Backup is on. Last backed up: <time>." (or "Waiting for internet"). Export and Import move under "Extra copies".
4. Settings: optional "Link a login so you can get your logs back on a new phone." with Email, Google and Apple buttons. Never forced.
5. Delete my account: deletes the server copy and the automatic account, then a fresh automatic account starts so backup continues (or stays off if you prefer; tell me). Delete everything on this phone: unchanged.

## Files I would touch
- Backend setting: turn on anonymous sign-in
- src/components/aerd/app-shell.tsx: auto account after setup, Settings status line, wording
- src/components/aerd/extras.tsx: backup status, link-a-login panel, delete account, privacy policy text
- src/routes/index.tsx and src/routes/__root.tsx: page descriptions
- src/test: one test that a new profile gets backup turned on
- AGENTS.md (backup rule), roadmap.md

## Every wording change found
1. Setup card: "Your health information stays with you." -> "Your logs back up automatically, and they are never sold." ("No email. No password." stays)
2. Setup subtitle: "Your profile stays on this device. No account needed." -> "Your logs stay on this phone and back up automatically."
3. Setup heading eyebrow: "A companion, not another account" -> "A companion, nothing to sign up for"
4. Popup subtitle: "Your information stays private on this device unless you sign in." -> "Kept on this phone and backed up privately. Never sold."
5. Page footer: "Private by default. On your device unless you sign in." -> "Private by default. Backed up automatically. Never sold."
6. Settings heading: "Account (optional)" -> "Backup"
7. Delete account warning: "...Logs on this phone stay unless you delete them too." -> "Permanently delete your automatic account and its backup? Logs on this phone stay unless you delete them too."
8. Privacy, short version: "Your health logs live on your phone... An account is optional..." -> "Your logs are kept on your phone and backed up automatically to your own private account storage. An account is created automatically so backup works. Never sold, no ads, no trackers."
9. Privacy, "What the app stores on your phone": "stays on your device by default" -> "is saved on your phone and backed up automatically"
10. Privacy, "If you choose to create an account" -> retitled "Your automatic backup" and rewritten to match: created automatically, only you can see it, used for backup only; linking a login is optional.
11. Home page description: "private on-device tracking" -> "private tracking with automatic backup"
12. Home page description "Private daily check-ins..." and site description "A free, private companion..." are still true and stay.

## Things to flag
- **Analytics conflict:** your privacy policy has a "Visitor statistics" section (basic visit counts, no cookies, no IDs). You said no analytics. Keep it, or remove it and turn off visit counting? I need your answer.
- **Linking Google/Apple:** linking email to the automatic account works. Linking Google or Apple to the same account may not work with the built-in sign-in, and could create a second, empty account instead. I would build email linking first and test Google/Apple. If they can't link, I'd hide them and tell you, not ship something broken.
- **Spam accounts:** open anonymous sign-up can be abused by bots. Low risk at your size; a bot check can be added later.
- **Preview vs live:** both share one backend, so test accounts from the preview land in the same place.
- **Build risk:** low. No new packages and no database change. The existing tests should keep passing; I'd update the one about restoring without an account.
- Accounts from people who never come back stay on the server until deleted. Tell me if you want them cleared after, say, 2 years.
