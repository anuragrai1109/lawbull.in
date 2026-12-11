# LawBull-only customer service handoff

Scope: Website vehicle service cards, legacy vehicle quick actions, document-renewal actions and public challan guide now remain on the LawBull domain. These links use `/challan/?service=<code>`, which selects the matching original service in the single LawBull intake/review/tracking workflow. The previously working legacy `/#/checkout` routes are not removed; this change stops sending vehicle-catalogue customers through them so the experience is consistent.

The public challan guide no longer promotes a direct external checkout or WhatsApp handoff, and the dashboard uses LawBull's existing locally hosted Supabase browser bundle instead of loading that library through jsDelivr. This reduces browser-facing third-party requests; it does not claim zero third-party processing: authenticated Supabase requests and any future approved server-side provider access still use those processors.

Government challan lookup remains unavailable when provider credentials are unconfigured. The dashboard is an assistance/enquiry service, not a verified government payment, legal settlement, completed order or delivered public e-service. Do not attempt to hide service limitations from customers.

QA: static check that 20 original vehicle service links point at internal `/challan/?service=` URLs, four quick actions and document renewals map correctly, all service codes are represented by the 23 cards, and the guide has no third-party portal CTA. Verify signed-in enquiry-to-ERP flow and payment/provider integration independently before describing it as end-to-end.
