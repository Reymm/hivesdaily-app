# HivesDaily: sign-in emails (owner-approved pattern, 4 December 2026)

A short personal welcome from Matt (first name only), then the link, then one plain line that the link
expires and to ignore the email if it was not asked for. No sell wording and no marketing.

Language: English. The app shows other languages too, but the auth project sends one template to everyone, so it is in English (no mixed languages in one email).

The app sends one email that works two ways: tap the link, or type the 6-digit code in the app
(`signInWithOtp` / `verifyOtp`). Both templates carry `{{ .ConfirmationURL }}` and `{{ .Token }}`. "Expire in one hour"
matches the auth default email OTP expiry (3600 seconds); keep it at that.

Where it goes: this app's backend auth settings (Lovable Cloud: Authentication, Email templates), which
Lovable manages. Hosted auth only sends custom template text through a custom SMTP sender, so a sender
address for this app has to be set up there first. Until then the default auth email is sent.

## 1. Magic Link (sign in to an existing account)

Subject: `Your HivesDaily sign-in link`

```html
<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#111827;max-width:520px">
  <p>Hi, it's Matt. Thank you for using HivesDaily. I hope it makes the itchy days a little easier to keep track of.</p>
  <p>Tap the button to sign in:</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#a85f12;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:999px">Sign in to HivesDaily</a></p>
  <p>Or type this code in the app: <b>{{ .Token }}</b></p>
  <p style="color:#4b5563;font-size:14px">This link and code expire in one hour. If you didn't ask for this, you can ignore this email.</p>
  <p>Matt</p>
</div>
```

Plain text:

```
Hi, it's Matt. Thank you for using HivesDaily. I hope it makes the itchy days a little easier to keep track of.

Tap the button to sign in:
{{ .ConfirmationURL }}

Or type this code in the app: {{ .Token }}

This link and code expire in one hour. If you didn't ask for this, you can ignore this email.

Matt
```

## 2. Change Email Address (add an email to your backup account)

Subject: `Confirm your email for HivesDaily`

```html
<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#111827;max-width:520px">
  <p>Hi, it's Matt. Thank you for using HivesDaily. I hope it makes the itchy days a little easier to keep track of.</p>
  <p>Tap the button to add this email to your HivesDaily backup:</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#a85f12;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:999px">Confirm this email</a></p>
  <p>Or type this code in the app: <b>{{ .Token }}</b></p>
  <p style="color:#4b5563;font-size:14px">This link and code expire in one hour. If you didn't ask for this, you can ignore this email.</p>
  <p>Matt</p>
</div>
```

Plain text:

```
Hi, it's Matt. Thank you for using HivesDaily. I hope it makes the itchy days a little easier to keep track of.

Tap the button to add this email to your HivesDaily backup:
{{ .ConfirmationURL }}

Or type this code in the app: {{ .Token }}

This link and code expire in one hour. If you didn't ask for this, you can ignore this email.

Matt
```
