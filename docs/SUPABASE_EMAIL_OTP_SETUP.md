# Supabase email OTP setup for LawBull

This repository uses Supabase Auth email OTP in `index.html`:

- Request: `supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true, data } })`
- Verify: `supabase.auth.verifyOtp({ email, token, type: 'email' })`

The website intentionally does not pass an email redirect URL for email OTP. The Supabase email template determines whether the message contains a code or a confirmation link. This document is the required dashboard configuration for code-only email.

## Supabase project

Project ref: `tsyqqzakgpnpjjtaeajq`

Open:
- [SMTP settings](https://supabase.com/dashboard/project/tsyqqzakgpnpjjtaeajq/auth/smtp)
- [Email templates](https://supabase.com/dashboard/project/tsyqqzakgpnpjjtaeajq/auth/templates)
- [Auth providers](https://supabase.com/dashboard/project/tsyqqzakgpnpjjtaeajq/auth/providers)

## Custom SMTP (Resend)

The `lawbull.in` sending domain has already been verified in Resend. Configure Supabase Custom SMTP with:

| Setting | Value |
|---|---|
| Sender name | `LawBull` |
| Sender email | `noreply@lawbull.in` |
| SMTP host | `smtp.resend.com` |
| SMTP port | `465` (SSL) or `587` (STARTTLS) |
| SMTP username | `resend` |
| SMTP password | Resend API key (enter privately in Supabase; never commit it) |

Do not create additional DNS records when Resend continues to show the domain as verified. Do not enable inbound MX records for this outbound-only use case.

## OTP email template

In the Supabase Auth email template used for **Magic Link** / passwordless sign-in, make the email display the OTP token variable `{{ .Token }}`. Do not use `{{ .ConfirmationURL }}` or a `TokenHash` confirmation URL for the code-only experience.

Suggested HTML:

```html
<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#222;">
  <h2 style="color:#142b4a;">Your LawBull verification code</h2>
  <p>Use this one-time password to securely access your LawBull account.</p>
  <div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:20px;background:#f4f6f9;text-align:center;">
    {{ .Token }}
  </div>
  <p>This code is valid for a limited time. Do not share it with anyone.</p>
  <p>Regards,<br><strong>Team LawBull</strong></p>
  <small style="color:#777;">This is an automated email. Please do not reply.</small>
</div>
```

Keep the configured OTP expiry and token length at secure supported defaults. Test using an inbox controlled by the owner.

## Signup confirmation setting

The current Supabase provider settings show **Allow new users to sign up** enabled and **Confirm email** enabled. Keep both settings enabled for the OTP-only flow: the submitted email OTP is the verification step for a new email account. Do not disable email confirmation merely to remove the link; change the **Magic Link** template to use `{{ .Token }}` instead. Recheck the provider settings after saving the template, and do not alter the signup policy unless a separate product/security decision requires it.

## Verification checklist

- [ ] Supabase Custom SMTP is saved and reports no configuration error.
- [ ] Email template sends `{{ .Token }}`, not a confirmation link.
- [ ] From header is `LawBull <noreply@lawbull.in>`.
- [ ] New customer signup receives a numeric OTP.
- [ ] Existing customer login receives a numeric OTP.
- [ ] Valid OTP signs in and retains the intended return route.
- [ ] Invalid/expired OTP is rejected; resend cooldown remains active.
- [ ] No password, OAuth, phone/SMS, CRM, or ERP behavior is unintentionally changed.

SMTP credentials and OTPs must never be stored in this repository or issue tracker.
