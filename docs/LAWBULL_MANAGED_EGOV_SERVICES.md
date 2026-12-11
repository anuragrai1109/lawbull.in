# LawBull managed service model and stay-on-site policy

Scope: Customer-facing service and eGov flows on https://www.lawbull.in. LawBull is the customer-facing **service provider**, not an affiliate redirect, lead marketplace or generic mediator. Requests, estimates, permissions, support and status stay in the LawBull account. Regulated advice/filing requiring licensed professionals or authority access is carried out by appropriately qualified team members or contracted professionals under LawBull's managed engagement. Do not imply LawBull is a licensed law firm or government authority.

## Required service lifecycle
1. Customer selects service, state/UT and details in LawBull.
2. LawBull verifies identity/consent appropriate to purpose; customers never supply OTP/authority passwords to staff or site unless through a duly approved integration.
3. LawBull operations reviews documents, jurisdiction, permission, availability and professional requirements.
4. LawBull confirms fee breakdown and scope, then creates an approved order and authenticated payment on its domain using its own contracted gateway (not yet enabled on eGov).
5. Authorised LawBull operations/provider integration does any required government step. No customer is redirected to a government, vendor or private provider checkout/portal. Where law requires **in-person attendance, OTP, biometric action, Aadhaar eSign or government-hosted identity challenge**, LawBull must tell the customer and cannot misrepresent completion or circumvent the requirement. Do not collect Aadhaar OTP in LawBull.
6. Upload accepted receipt/status to LawBull only after evidence from authority or approved provider; map into existing ERP CRM, orders, invoices and support cases.
7. Customer tracks case and messages through LawBull, and receives verified documents/status.

## Changes
- Replaced eGov public copy and homepage/footer intermediary branding with a truthful LawBull-managed service-provider description. Explicitly preserves licensed-professional qualification requirements.
- Removed WhatsApp customer handoff from login, floating support widget and bot; LawBull assistant and #/consult are on-domain.
- Kept existing 27 eGov service codes and 36 region selector. Enquiry integrity fixes ensure truthful submission acknowledgements.
- Government APIs, e-sign, authority payment and filing are NOT activated by this copy/UI change.

## Tests to complete
Desktop/mobile public service-selection, login/OTP, enquiry submission, approval/CRM visibility and ERP assignment, accessibility, government-availability explanation, no offsite service CTA, correct site branding. End-to-end checkout and statutory processing must be implemented/verified with LawBull's authorised contract and evidence before advertising fully digital order execution.
