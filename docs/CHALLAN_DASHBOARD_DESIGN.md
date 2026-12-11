# LawBull vehicle dashboard redesign — lookup first
Date: 11 Dec 2026

Changes in /challan/:
- Hero with clear, helpful headline, quick lookup anchor, service browsing and branded visual composition using an existing local LawBull SVG illustration (no outside video or network tracker).
- Move the existing three-step request/review/tracking flow above the full static 23-service catalogue. Preserve every service code, consent/authorization, JWT-backed request submission and API lookup.
- Add quick service shortcuts, a compact explanation of LawBull's review process, realistic FAQ and a sticky two-action mobile bar.
- Make card selections scroll back to the same request form; original ?service= deep links continue.
- No claim of instant government settlement, verified fines, live integrations, payment or official affiliation.

QA:
- Validate original 23 service choices, check lookups only for authorised challan services and optional registration for applicable legal/licence enquiries.
- Verify visual viewports 320, 375, 768, 1024 and 1440px, keyboard accessibility, reduced motion, popup behaviour and no horizontal overflow.
- Test signed-out and signed-in lookup/enquiry flow; any provider-unavailable state must remain explicit.
- Static page design does not require a video download, media CDN or additional vendor credentials.
