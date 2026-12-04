# LawBull CRM

Staff-only CRM for LawBull, served at **lawbull.in/crm/**. Everything for it lives in this folder.

| File | What it is |
|---|---|
| `index.html` | The CRM: Overview, Pipeline, Quotations, Invoicing, Campaigns, Team. India / Global switch. |
| `crm.sql` | Supabase tables, staff-only access rules, and the trigger that turns website enquiries into leads. |

It uses the same Supabase project and sign-in as the main site (`../index.html`). Owner and staff accounts can open it; customers see a "staff only" message.

## Setup (once)

1. Run `../supabase/schema.sql` if you haven't already, then run `crm.sql` in Supabase → SQL Editor.
2. In the `profiles` table, set `role = 'staff'` for each team member. `anurag.lawbull@gmail.com` is already `owner`.
3. Sign in on lawbull.in, open the dashboard, and click **Open CRM**.

## How it works

- Every enquiry submitted on lawbull.in becomes a **New** lead (Global if the country isn't India).
- India quotes add 18% GST; Global quotes are export of services, zero-rated under LUT.
- An accepted quote turns into an invoice (due in 15 days) with one click.
- USD deals are converted at ₹84 for totals (`USD` constant in `index.html`).
- **Load demo data / Clear demo data** add and remove rows marked `is_demo`, so real records are never touched.

## Not yet done

- Campaigns and payment reminders are recorded, not sent. That needs an email/SMS/WhatsApp provider.
