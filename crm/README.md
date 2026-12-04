# LawBull CRM

Team CRM for LawBull (black-and-gold LawBull branding; logo files in `brand/`), served at **lawbull.in/crm/**. Everything for it lives in this folder.

| File | What it is |
|---|---|
| `index.html` | The CRM: Overview, Pipeline, Quotations, Invoicing, Campaigns, Team. India / Global switch. |
| `crm.sql` | Supabase tables, role-based access rules, and the trigger that turns website enquiries into leads. |

It uses the same Supabase project and sign-in as the main site (`../index.html`).

## Who can do what

| Role (`profiles.role`) | Shown as | Access |
|---|---|---|
| `owner` | **Admin** (anurag.lawbull@gmail.com) | Everything, including adding and removing team members. |
| `sales` | **Sales** | Their own leads plus any unassigned enquiry (it becomes theirs once they work it), their own quotations, and invoices raised from them. Can see campaigns. Cannot mark invoices paid, create campaigns, load demo data or see other people's deals. |
| `staff` | **Back office** | Everything except team roles. |
| `customer` | — | No CRM access. |

These rules are enforced in the database, not only in the page.

## Setup (once)

1. Run `../supabase/schema.sql` if you haven't already, then run `crm.sql` in Supabase → SQL Editor.
2. Each team member creates an account on lawbull.in with their email.
3. Admin signs in, clicks **Open CRM**, goes to **Team → Add a team member**, enters their email and picks **Sales**.

## How it works

- Every enquiry submitted on lawbull.in becomes a **New** lead (Global if the country isn't India).
- India quotes add 18% GST; Global quotes are export of services, zero-rated under LUT.
- An accepted quote turns into an invoice (due in 15 days) with one click.
- USD deals are converted at ₹84 for totals (`USD` constant in `index.html`).
- **Load demo data / Clear demo data** add and remove rows marked `is_demo`, so real records are never touched.

## Not yet done

- Campaigns and payment reminders are recorded, not sent. That needs an email/SMS/WhatsApp provider.
