# Drafting payment handoff: verified implementation and rollout boundary

Updated 11 Dec 2026. Customer screenshot showed a completed drafting wizard ending in "Request sent" rather than payment.

## Changes in this PR
- Drafting wizard's fifth step says Checkout and uses a consented, first-party session-limited transfer instead of creating another `wizard_drafting` enquiry. Other service wizards continue unchanged.
- Routes standard guided draft to `draft-instant`, professional draft to `draft-lawyer`, and lawyer review to `draft-review`. Professional-only catalogue items cannot become guided drafts.
- Preserves document code, name, customer contact, selected method, document-specific answers and any optional add-on requests in a browser-session-only record (30-minute expiry). Navigates via `/#/checkout/<service-code>` without sending details or PII in a URL or to any external company.
- The existing checkout pulls authoritative prices and permitted methods from LawBull ERP, prefills the buyer fields and up to 2,000 characters of draft notes, and submits an actual authenticated order only after customer confirmation. The browser never picks a payable amount.
- If the ERP catalogue, service permission or payment method is unavailable, the **drafting** checkout shows a truthful unavailable/retry state, NOT a "Request sent" success or a dummy payment page. When checkout is offline, users can optionally click **Request a quote instead**; only that explicit action writes a `wizard_drafting` enquiry, and no order or payment is claimed. No provider checkout or external navigation is added.
- Existing paid-order, invoice and webhook logic from the ERP source remains unchanged.

## Production blocker independently verified (read-only)
On the active LawBull Supabase project `tsyqqzakgpnpjjtaeajq`, `erp.website_checkouts` and `private.website_service_catalog()` do not exist. ERP code includes the unopened migration `erp/database/migrations/0045_website_checkout.sql` but its own docs label it a draft for owner review, with live service fees, accounting changes, legal-policy checks and invoice posting. The Vercel ERP backend production environment does not have any `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` entries. Do not claim immediate payment, real-time invoice or order completion until the database migration is reviewed, applied, and the gateway/bank transfer credentials and flow are tested against an authorised staging customer.

## Payment activation checklist
- Review migration `0045_website_checkout.sql` and proposed professional fees and GST treatment with finance/CA. Apply to the correct active ERP database with snapshot and rollback strategy.
- Configure and test Razorpay or verified LawBull bank/UPI details in ERP company profile. Do not invent bank details.
- Validate ERP public catalogue, CORS and RLS; complete a test authenticated drafting order and verify sales order, payment, invoice and CRM visibility on a non-production tenant before production.
- Release only when both the website and ERP deployment have passed checks.
