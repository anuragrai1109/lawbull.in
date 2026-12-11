# Stamp-paper order request: one workflow on LawBull

## Customer entry points
- Homepage **Order Stamp Paper** quick card with state selection → `/stamp-paper/?state=...`
- eGov `/#/egov` highlighted stamp-paper service card and hero button → `/stamp-paper/`
- Legacy `/#/egov/e-stamp` and `/#/checkout/egov-stamp` → dedicated stamp-paper page
- SEO page `/services/e-stamp-agreement/` → dedicated stamp-paper page.
- No third-party site or government portal redirects from the order request journey.

## Requested fields
Required: first party name, second party name, purpose, state/UT, consideration in INR (zero allowed), contact name and valid Indian mobile, consent. Optional: comment/other details, document category, preferred stamp value, email. Consideration is NOT the amount of stamp duty. Nothing is charged at submission.

## Data integration
Uses the existing Supabase production project configured in `assets/js/lawbull-supabase-config.js` and the existing `public.enquiries` table with its current RLS policies. Do not duplicate ERP/CRM. The record has `form_type='stamp_paper_order_request'`, `Service code='e-stamp'`, jurisdiction, party details, customer contact, generated request reference, consent timestamp, and `Order stage='Pending eligibility review and quote'`. Authenticated users are linked by `user_id`; guest requests use null per existing RLS. The reference is NOT a certificate number or confirmed invoice number.

## Next actions after a request
1. LawBull staff reviews jurisdiction, instrument category and whether issuing channel is authorised.
2. LawBull verifies stamp duty and related government charges, shares separated fee quote, and requests approval.
3. Once approved by customer and a permitted payment/stamping provider has been configured, LawBull backend may create an actual paid order and issue tracking workflow.
4. Only after externally verified issuance can LawBull share a certificate, receipt and fulfilled status. Regulated professional execution and identity verification remain subject to local law.

No e-stamp provider or payment integration is added in this PR. There is no fake order success, certificate issuance, promised turnaround or fixed fee. Never request customer Aadhaar OTP.

## Release QA
- Test 36 states from homepage and the direct form, especially Delhi (NCT).
- Verify input validation, 0 consideration, 2-decimal precision, large amounts and HTML injection rendered safely via `textContent`.
- Verify form review and editing, consent, client-side request submission lock and helpful error.
- Run authorised non-production insert and CRM staff readback; **do not send synthetic customer data into production**.
- Verify mobile 320px to desktop, keyboard navigation, links, and LawBull-owned assets.
- Obtain owner approval before merging production, and confirm provider commercial terms before any e-stamp issuance or online payment.
