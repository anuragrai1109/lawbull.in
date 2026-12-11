# LawBull eGov submission integrity and CRM validation

**Observed:** The eGov wizard collected name and mobile in step 2, then again at final confirmation. A successful `enquiries` write was followed by telemetry, but telemetry throwing could display an error and trigger a duplicate submission.

**Fix:** eGov service details now collect state/UT, district and service-specific information only. Full name/mobile are collected at final confirmation. Server-accepted regions are checked again before submit; the CRM payload records both service code and jurisdiction. A successful database write is marked received before best-effort analytics, preventing misleading failures when telemetry is down.

**Testing:** Node VM harness runs the exact frontend `wzSubmit` function with a mocked database and browser fields. Includes success, insert failure, analytics failure, invalid region and no duplicate contacts. No production lead is created.

**Existing backend inspection (read-only):** Production LawBull Supabase `tsyqqzakgpnpjjtaeajq` holds public.enquiries (JSON payload, form_type, status, user_id and session_id), RLS enabled. Anonymous and authenticated users can INSERT with null/self user_id as designed; authenticated users can read their own, and staff role can read/update; the `erp_api` role is granted read access. On 11 Dec 2026, aggregation returned zero stored `wizard_egov` enquiries — no actual eGov success was available to validate through ERP. Do not put test customer identity information in production.

**Future gates:** Validate an authorised, non-production end-to-end CRM lead, confirm customer visibility across ERP and email/OTP login, add server-side anti-spam/rate-limits if needed and approve provider API/payment integrations before claiming official filing.
