# LawBull eGov expansion — 11 December 2026
Source review: existing LawBull /#/egov public page and website source; DigiLawyer public /e-govt page read-only; Indian state/UT list cross-checked with the Ministry of Home Affairs and Constitution resources.

Changes:
- All 28 states and 8 union territories are selectable for each eGov service. This is geographic coverage for **enquiries**, not guaranteed official portal availability.
- Original 13 service IDs are preserved; 14 additional common services added: birth, death, marriage, income, caste, domicile, character, affidavit, court status, certified copy, petition, succession, voter and other certificate.
- Existing state text field replaced by required region dropdown; district/city optional.
- Grouped searchable service cards in the current wizard; 27 request choices in four groups.
- Existing signed-in/guest enquiry submission, consent and CRM mapping preserved; service code included with records.
- Egov uses one LawBull wizard instead of creating duplicate checkout entry cards. Deep link /#/egov/e-birth etc selects service; default route still /#/egov.
- No offsite customer redirect, unapproved govt provider, payment or e-sign API enabled. Any authority submission must be approved and verified per jurisdiction.
QA: verify every state, service group, search, form input, enquiry submission and CRM lead mapping with authorised test data. No real Aadhaar/PAN/Passport numbers in public notes.
