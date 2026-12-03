# Website legal review pack — India, United States, Canada

> Prepared for qualified counsel. This is **not legal advice**, not a compliance assessment and not a certificate. It lists what the website currently says and does, and the issues counsel should assess. Laws must be checked as in force on the date of review.

## 1. What the website does (facts for counsel)

- **Operator:** "Muffin Data". The registered legal entity, address and jurisdiction are **not confirmed** (`src/config/site.js` has placeholders; Terms name India as governing law, "confirm with counsel").
- **Purpose:** invites companies worldwide to submit descriptions of business datasets they may sell or license to Muffin Data. Muffin Data states it buys datasets and supplies them to AI developers ("partner AI brains").
- **Personal data collected:** forms collect names, designations, business emails, phone numbers, company details and free-text descriptions. See `../FORM_AND_DATABASE_AUDIT.md`.
- **Processors:**
  - Cloudflare Workers + D1 (storage). Region not configured; Cloudflare chooses the location.
  - Resend (email).
  - Google Analytics 4, **only if the founder adds a Measurement ID, and only after visitor opt-in**.
- **Cookies:** strictly necessary only today. After GA4 is enabled, optional analytics cookies with opt-in consent (Basic Consent Mode). Drafts: `COOKIE_POLICY_DRAFT.md`, `PRIVACY_POLICY_DRAFT.md`.
- **Public statements to review:**
  - "We buy business data… across the globe"
  - payment and exclusivity statements ("24-month exclusivity on qualifying purchases", "no fixed prices or guaranteed payment")
  - "reply within two business days"
  - "de-identify… to train our partner AI brains"
  - the data-buyer directories naming third-party companies, with sourced, labelled payment information
  - Privacy Policy commitments: Grievance Officer, 30-day resolution aim, 24-month retention

## 2. Issues for counsel — all three regions

1. **Privacy notice adequacy:** content, timing (at the point of collection on each form) and language.
2. **Cookies and analytics:** whether a single global opt-in banner is appropriate, and whether the GA4 configuration (no Google signals, no ads, data-retention setting) and disclosures suffice.
3. **Cross-border transfers:** the data flows from the visitor's country to Cloudflare, Resend and Google (US), and to the team mailbox.
4. **Security and breach notification** obligations, and whether to make public statements about them.
5. **Retention:** the stated 24 months vs no automated deletion today, and email copies.
6. **Individual rights handling:** access, correction, deletion, withdrawal, nomination, appeal. Process and response times.
7. **Marketing claims and representations** about buying, payment, exclusivity and buyers ("partner AI brains"), including consumer-protection and unfair-practices exposure.
8. **Third-party names** in the buyer directories: trademark use, accuracy and defamation risk. The "not an endorsement / no relationship" wording.
9. **Intellectual property and database rights** in datasets, copyright in documents, trade secrets and confidentiality, as presented to suppliers.
10. **Data provenance and lawful authority:** whether the website's guidance ("you must own or have authority") and the submission terms are adequate.
11. **Disclaimers:** Terms of Use limitation-of-liability wording and the governing-law choice.
12. **Contact and grievance handling:** the named officer or role, and channels.

## 3. India — instruments for counsel to examine

- **Digital Personal Data Protection Act, 2023** and the **Digital Personal Data Protection Rules, 2025** (notified November 2025 with phased commencement). Counsel to confirm **which provisions are in force on the review date**, and obligations covering:
  - notice and consent
  - legitimate uses
  - data-fiduciary duties
  - Significant Data Fiduciary status (unlikely, to be confirmed)
  - consent managers
  - children's data
  - breach intimation
  - grievance redressal and the Data Protection Board
  - transfers outside India
- **Information Technology Act, 2000** and the rules under it, to the extent still applicable alongside the DPDP framework.
- **Sector rules** relevant to suppliers' datasets, e.g. RBI payment-data storage.
- **Copyright Act, 1957**, contract law, and confidentiality / trade-secret protection (no statute; contract and equity).
- **Consumer Protection Act, 2019** (advertising claims), if applicable to B2B marketing.

## 4. United States — for counsel to identify based on actual operations

Ask counsel to determine applicability from Muffin Data's real users, revenue, volumes and data flows. Examples to consider:

- **FTC Act §5:** deceptive or unfair practices, including privacy and AI-data claims.
- **State comprehensive privacy laws:** CCPA/CPRA thresholds and others.
- **State data-broker registration laws:** relevant because Muffin Data **resells** data.
- **Federal rules restricting bulk sensitive-data transfers** to countries of concern (DOJ Data Security Program) and the Protecting Americans' Data from Foreign Adversaries Act.
- **Sector laws** affecting suppliers' datasets: HIPAA, GLBA, FERPA, COPPA.

## 5. Canada — for counsel to examine

- **PIPEDA**, and **provincial private-sector laws**: Quebec (Law 25, including cross-border transfer assessments and the person in charge of personal information), Alberta PIPA, BC PIPA.
- **Canada's Anti-Spam Legislation (CASL),** if commercial electronic messages are sent beyond replies to enquiries.
- Recent Canadian regulator findings on personal information in AI training data, as they bear on supplier guidance.

## 6. Page-by-page items to review

| Page | Item |
|---|---|
| /privacy-policy | Entity, address, legal bases, Grievance Officer, 30-day aim, 24-month retention, transfers; GA4 additions (draft) |
| /cookie-policy | Currently says "no analytics cookies". Must be replaced before GA4 is enabled (draft) |
| /terms-of-use | Governing law (India, unconfirmed), liability limits, entity name |
| /data-submission-terms | Enquiry ≠ sale; licence to evaluate submitted information |
| /data-acquisition-policy, /exclusivity-agreement | 24-month exclusivity limited to the defined dataset; payment conditions |
| /data-buying-companies-* , /top-paying-companies-for-data | Third-party names, reported figures, nofollow links, disclaimers |
| /us-data-protection | List of US frameworks: accuracy, "not legal advice" |
| Forms | Notice at collection, acknowledgement wording, minimisation |
