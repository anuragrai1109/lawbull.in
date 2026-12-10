# LawBull — 2Factor SMS OTP via Supabase Auth

This integration keeps Supabase Auth as the sole OTP authority. Supabase generates the OTP and verifies it through the existing `verifyOtp({ phone, token, type: "sms" })` flow. The signed Supabase Send SMS Auth Hook forwards that same code to 2Factor for delivery.

## Required 2Factor setup

1. Create/activate a 2Factor account and obtain its API key.
2. Confirm the account's current OTP tariff, sender/header and route with 2Factor. Published rates can vary by plan and volume.
3. Complete Indian DLT onboarding for LAWBULL PRIVATE LIMITED: Principal Entity registration, approved sender/header, and an approved OTP content template.
4. Create the OTP template in 2Factor and note its exact template name. It must place the supplied code in the first variable (`var1`) and comply with the approved DLT template.

## Supabase Edge Function secrets

Set these as Supabase Edge Function secrets (never in frontend code, GitHub, or chat):

- `TWOFACTOR_API_KEY`: 2Factor API key.
- `TWOFACTOR_TEMPLATE_NAME`: exact approved 2Factor template name.
- `SEND_SMS_HOOK_SECRET`: Supabase Auth Send SMS Hook signing secret in Standard Webhooks format, e.g. `v1,whsec_<base64-secret>`.

Generate a fresh signing secret in a trusted terminal:
```sh
echo "v1,whsec_$(openssl rand -base64 32)"
```

Deploy the function and set secrets using the Supabase CLI:
```sh
supabase functions deploy send-sms-2factor --project-ref tsyqqzakgpnpjjtaeajq --no-verify-jwt
supabase secrets set --project-ref tsyqqzakgpnpjjtaeajq \
  TWOFACTOR_API_KEY='…' \
  TWOFACTOR_TEMPLATE_NAME='…' \
  SEND_SMS_HOOK_SECRET='v1,whsec_…'
```

## Enable the Supabase Auth hook

In Supabase Dashboard → Authentication → Hooks → Send SMS:

- Enable the Send SMS hook.
- Select HTTP endpoint.
- Endpoint: `https://tsyqqzakgpnpjjtaeajq.supabase.co/functions/v1/send-sms-2factor`
- Signing secret: the exact same `SEND_SMS_HOOK_SECRET` value set for the Edge Function.

Keep Phone provider enabled and SMS auto-confirm disabled. Do not enable the hook until all three function secrets and the approved provider template are in place; the function intentionally fails closed if configuration is missing.

## Security and verification

- Supabase generates and verifies OTPs; 2Factor is only the SMS transport.
- The function verifies Supabase's Standard Webhooks signature before using the phone number or OTP.
- API key and hook secret remain server-side.
- Phone numbers must be E.164; malformed payloads are rejected.
- The provider request has a short timeout to fit Supabase Auth hook limits.
- Do not log OTPs, API keys, full phone numbers, or provider message bodies.
- Test with a LawBull-controlled handset and confirm both SMS delivery and successful Supabase session creation. Also test wrong, expired, and replayed codes before enabling for all customers.
