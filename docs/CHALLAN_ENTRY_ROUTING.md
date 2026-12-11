# LawBull challan entry routing

The website header's Vehicle & Challan link opens `/challan/` in a new tab. The vehicle registration form opens `/challan/#vehicle=...`, so the validated registration can be prefilled without sending it to a third-party provider. Existing legacy `/#/vehicle` deep links remain available to avoid breaking bookmarks and the separate RTO/vehicle service flows.

The challan dashboard is served under LawBull and already calls `/api/challan-lookup` for authenticated lookups. In the absence of approved `PARIVAHAN_API_URL` and `PARIVAHAN_API_KEY` production configuration, the API returns HTTP 503 with an unavailable message, not a fictional zero-challan result. Requests for assistance can still be submitted through the existing enquiry workflow; this is not a completed order or payment.

QA required: header navigation in desktop/mobile, registration prefill, lookup signed-out/invalid-input/unavailable paths, authenticated lookup with approved test provider, and authenticated enquiry-to-ERP trace. Do not enable a challan provider or collect payment before owner-approved provider/API terms and an end-to-end test.
