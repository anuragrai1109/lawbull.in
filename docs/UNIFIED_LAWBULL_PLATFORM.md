# One LawBull brand and platform

LawBull is the only customer-facing brand across the public website, traffic challan centre, customer portal, and CRM/ERP staff workspace. The legal entity is LAWBULL PRIVATE LIMITED, shown only where company particulars or legal attribution are required. Do not display “LawBull Financials” as a separate brand, site title, company, or service provider.

## Application surfaces

- Public entry: https://www.lawbull.in/
- Challan workspace: https://www.lawbull.in/challan/ (also linked from /#/vehicle)
- Customer account and service orders: LawBull public website
- Staff ERP/CRM: https://erp.lawbull.in/
- Authenticated ERP API: https://api-erp.lawbull.in/

These are **one business and one service lifecycle**, despite separate deployed services and Git repositories. Keep the public website repository public and the existing ERP/backend repository private. Do not copy private backend source, credentials, customers, or internal reporting into the public repository to achieve unified branding.

## Workflow contract

Customer service discovery → authenticated request/vehicle verification → authorised live challan lookup, where configured → order/quotation → verified payment → organisation-scoped service case → assigned professional/operations team → receipts and evidence → customer confirmation → after-sales support and accounting reconciliation.

Do not label an enquiry as a paid order, imply a government payment is made before confirmed, or display unavailable challan records as zero. Reuse existing ERP CRM, service, invoice and accounting records. Preserve consent-based analytics, role-based access, tenant isolation and the approved Supabase production project. Provider integrations, live checkout, and statutory claims must be separately approved, integrated and verified before publication.

## Release rules

Implement in dedicated feature branches and PRs in each repository. Do not merge or deploy production without owner review. Preserve existing custom domains and build/deploy configurations. Verify public page rendering, links, customer login, authenticated API/ERP integration, mobile view, and end-to-end test records on a non-production tenant before releasing.
