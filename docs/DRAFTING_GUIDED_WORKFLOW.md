# LawBull drafting workflow update — 11 December 2026

## Sources reviewed
- LawBull current /#/drafting page and its original drafting catalogue in index.html (14 document types) — retained and reused.
- DigiLawyer public legal-document-drafting page, read only, confirms the sequence document choice -> tailored inputs -> method -> optional stamping -> payment -> delivery, with services for rent agreements, NDAs, service agreements, wills, professional review and drafting.
- No competitor user account, APIs, text templates, images or private content were copied.

## Implemented in the existing LawBull page
- New discoverability banner, eight popular document links and working search over the 14 original document categories.
- Direct links /#/drafting/nda, /#/drafting/rent-res etc select the existing document-specific wizard without another page.
- Four guided stages: choose document; enter its original questions; choose method + optional quote requests; review draft or brief; submit to existing LawBull CRM.
- Existing self-draft generation remains available for nine standard documents. Drafts are prominently identified as unreviewed working documents.
- Five professional-only documents force 'lawyer' method and present request brief, not an invented final instrument.
- Professional review requires a short non-sensitive description; customers are instructed not to paste the full confidential document in a generic enquiry field. A secure upload/transfer must be implemented before receiving the full document.
- Optional stamp paper links to /stamp-paper/ on LawBull, an independent request with state and parties. The drafting add-on only signals interest and does not generate certificates, signatures or shipment.
- Existing form_type wizard_drafting, user consent, quote-before-payment and existing ERP-facing enquiries mechanism retained.

## Not yet integrated
- Secure private file-upload facility with customer/role-scoped RLS and malware checks.
- Qualified professional assignment/revision portal, payments, executed eSign, government e-stamping, deliverable downloads and final order reconciliation.
- End-to-end authenticated QA with approved test account.

## QA
Run Node CI tests and preview, exercise document links/search, self draft/copy, professional-only gating, review brief required length, e-stamp link and quotation disclaimer. Confirm mobile layouts and accessibility before production.
