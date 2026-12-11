# LawBull challan: verified provider integration and superior case workflow

Status: design specification only; **no provider is enabled, no paid lookup or payment has been executed**.

## Source and ethical boundary
A read-only review of the user-opened DigiLawyer admin page at `/runs/new` showed a run form, customer/workspace selection, RC batch entry and five selectable source labels: SurePass, Parivahan (identified there as Tradetu), ULIP, ITMS Notice and Virtual Court. Do not reproduce its proprietary UI, private code, APIs, nonpublic endpoints, credentials or customer records. Do not automate the competitor's admin account or circumvent access controls or detection. Site visits may expose IP and session details; a hardware MAC address is not normally transmitted over the Internet to a remote website. This does not guarantee anonymity.

Independent public references:
- SurePass challan lookup/payment: https://surepass.io/challan-payment-api/
- SurePass monitoring: https://surepass.io/challan-monitoring-api/
- ULIP official portal: https://goulip.in/home/
- Government e-Challan portal: https://echallan.parivahan.gov.in/
- MoRTH data sharing policy: https://www.morth.gov.in/sites/default/files/circulars_document/Data-Sharing-policy-20082025-merged.pdf

Public availability of documentation **does not** grant LawBull API access, payment authority, scraping rights or government affiliation. Confirm license, permitted use, lawful basis, data retention, liability, uptime, rate limits and price before integrating any source. Review statutory/consumer-facing claims with an advocate.

## Current LawBull implementation (verified in source)
- Website entry: `/#/vehicle` and dedicated `/challan/`.
- Frontend: `challan/index.html`, `challan/challan.js`, `challan/import.js`.
- Server endpoint: `api/challan-lookup.js`. Requires bearer session, verifies Supabase user, limits lookup to 10 registration numbers, sends each registration to the configured HTTPS upstream.
- On unavailable/missing `PARIVAHAN_API_URL` or `PARIVAHAN_API_KEY`, returns HTTP 503 rather than fabricated records.
- Assistance requests: `enquiries` insertion with authorization and consent; this is not an order, challan settlement or verified payment.
- Fleet import supports up to 100 registrations for assistance requests. Lookup limit remains 10 per API call.

## Priority features (LawBull-specific, original product design)
1. A trusted data report per vehicle: registration, challan number, issuing authority, observed offence/date, amount, source, source timestamp, and certainty/availability. Show `unavailable`, `not returned` and `zero confirmed` as **different states**.
2. Batch-run workflow with progress, partial failure, retry only for transient error, cancellability, per-vehicle dedupe, access-scoped result exports and auditable source timestamps.
3. Source-selection *policy* configured server-side by LawBull. A primary approved source, optional approved secondary fallback, source-specific circuit breakers, quotas, billing and isolated adapters. Never send credentials to the browser.
4. Challenge/court decision flow: eligibility evaluated by jurisdiction and qualified professional. Avoid a blanket promise of fine reduction, settlement timeline or court outcome.
5. Customer case/order lifecycle connected to existing LawBull ERP: enquiry -> professional review -> quotation -> accepted order -> payment verification -> fulfilment -> evidence/receipt verification -> customer confirmation -> after-sales support. Reuse existing CRM, sales, finance and helpdesk objects.
6. Fees: present statutory dues, LawBull service fee, taxes and provider charges clearly and separately. Do not call a payment 'government fine paid' until the authority/provider confirms settlement with a receipt.
7. Fleet workspaces: organization and fleet-owner permissions, invites, batch exports, alert thresholds, status aging and scheduled monitoring only if customer consent and provider agreement allow.
8. Mobile-first and accessible UI with responsive table/cards, keyboard operation, no surprise pop-ups, and Hindi/English service help. Brand and legal identity remain LawBull / LAWBULL PRIVATE LIMITED.

## Server-side adapter contract
```ts
type ChallanSource = 'surepass' | 'ulip' | 'licensed-partner';
type LookupState = 'verified-zero' | 'records-found' | 'source-unavailable' | 'not-covered' | 'partial';
interface NormalizedChallan {
  registration: string;
  challanNumber: string;
  authority?: string;
  state?: string;
  issueDate?: string;
  offence?: string;
  amountRupees?: number;
  status?: string;
  source: ChallanSource;
  fetchedAt: string;
  evidenceAvailable?: boolean;
}
interface LookupEnvelope {
  requestId: string;
  registration: string;
  state: LookupState;
  source: ChallanSource | null;
  checkedAt: string | null;
  challans: NormalizedChallan[];
  errorCode?: 'AUTH_REQUIRED' | 'PROVIDER_UNCONFIGURED' | 'RATE_LIMITED' | 'TIMEOUT' | 'UPSTREAM_FAILURE';
}
```
Adapters must reject inconsistent registration numbers and unparseable challan references/amounts. Reconcile duplicate records by (authority, challan number, registration); keep source provenance. Only use `verified-zero` when the provider attests an authoritative complete negative result for the requested jurisdiction/scope. Do not conflate empty array, timeout and zero challans.

## Security and privacy
- Backend-to-provider requests only from LawBull-owned infrastructure under LawBull's own contractual API account; avoid direct browser requests to providers and especially competitor domains.
- Use existing Supabase JWT verification and organization-scoped RLS; verify consent, vehicle authorization, purpose and retention before a lookup.
- Keep personal information, RC owner/mobile, challan imagery, chassis fragments, provider tokens and audit logs off public URLs, analytics events and client-side storage when not essential.
- Provider tokens in encrypted server environment variables only; log request IDs, bounded diagnostic codes and redacted registration, never whole provider payloads/secret-bearing headers.
- Validate HTTPS URLs against explicit approved domains, protect against SSRF/redirects, limit requests and concurrency, set timeouts and idempotency keys.
- Confirm allowed caching and retention in contract and privacy notice. Restrict roles and export permissions; support deletion/retention workflows consistent with applicable requirements.
- Payment initiation, webhook signature validation, reconciliation and receipt persistence require a separately approved gateway and explicit release QA.
- No change to Supabase project. Active production is `tsyqqzakgpnpjjtaeajq`; intentionally inactive `trmyghyompbjppcsjnsh` must remain inactive.

## Approval / provider decision gates
- **SurePass**: Public vendor claims RC lookup, monitoring and payment API. Obtain written commercial offer, sandbox, API terms, permitted purposes, service coverage and accuracy/SLA proof.
- **ULIP**: Official registration and approved-use-case process. Check whether LawBull's consumer-facing challan use qualifies and which fields are permitted.
- **Tradetu / other integrators**: DigiLawyer UI label alone is insufficient proof of API entitlement, price or provenance. Independently verify corporate/vendor documentation and approvals before use.
- **Virtual Court / ITMS Notice**: Do not programmatically defeat CAPTCHA, impersonate users, or scrape restricted systems. Prefer authorised APIs or an operator-assisted workflow consistent with terms.

## Acceptance tests
- Signed-out requests return 401; malformed and >10 registrations return 400; inactive provider returns 503 without leaking credentials.
- Each allowed vehicle maps to a scoped lookup result with source and freshness; empty upstream response must not be shown as confirmed zero unless contract and source definition justify it.
- Simulated upstream timeout and partial failure produce distinguishable per-vehicle errors; retries do not duplicate charges.
- Fleet import blocks malformed, duplicate, oversized, cross-tenant and unauthorized requests.
- Customer permission and cross-organization isolation tests pass, including history, exports, documents, payment data and realtime.
- Only verified payment and authority receipt changes challan status to `paid` / `resolved`; refunds and webhook replays are idempotent.
- Approved non-production test vehicles are used, no real customer data copied to test systems; verify on desktop and midrange mobile.
- Run security scans and CI, attach reports, obtain owner/advocate review, then authorize production deployment.

## Dependencies and current blockers
Provider legal access/credentials, contract scope and commercial approval remain unverified. Existing production `PARIVAHAN_API_URL` and `PARIVAHAN_API_KEY` have not been configured as of the 11 Dec 2026 inspection. This specification must not be interpreted as operational API access or a complete payment workflow.
