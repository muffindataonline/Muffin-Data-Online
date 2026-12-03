# Form and database audit (25 Nov 2026)

> **Read-only audit.** No form, schema, API or database was changed in this round, apart from two attributes that are not visible to users:
>
> - a `data-form` attribute on each `<form>` tag
> - a call to the consent-gated analytics submit counter after a successful submission
>
> Neither changes fields, validation, storage or emails.

## 1. Architecture

**Flow:**

1. The browser posts JSON to `POST /api/submissions/:kind` (`src/lib/api.js`).
2. The Cloudflare Worker (`worker/index.js`) validates it with the same Zod schema the browser uses (`shared/schemas.js`).
3. The data is stored in D1 table **`submissions`**.
4. Two emails are sent through Resend: one to the team (`MAIL_TO`) and an acknowledgement to the submitter.

**`submissions` columns (migration 0004):**

| Column | Notes |
|---|---|
| `id` | Prefixed, e.g. `MDS-XXXXXXXX` |
| `kind` | Which form |
| `created_at` | |
| `full_name`, `email`, `company`, `country`, `industry` | |
| `payload` | **Full validated submission as JSON** |
| `ip_hash` | SHA-256 of salt + IP, truncated |
| `user_agent` | First 300 characters |
| `status` | Default `new` |
| `email_notified` | |

Indexes: `created_at`, `(kind, created_at)`, `(ip_hash, created_at)`, `company`.

**Legacy tables** (`enquiries`, `referrals`, `contact_messages`, `quotes`) are from earlier versions. They are no longer written to, but may still contain personal data (see §6).

## 2. Forms and fields

**Notation:** R = required · O = optional · BE = business email (free webmail rejected) · tel = must start with + and a country code.

### A. Sell your data — `kind=sell`, `/sell-your-data`, 3 steps

| Step | Field | Rule | Personal or confidential? |
|---|---|---|---|
| 1 | fullName | R | Personal |
| 1 | designation | R | Personal |
| 1 | email | R, BE | Personal |
| 1 | phone | R, tel | Personal |
| 1 | company | R | Business |
| 1 | website | O | Business |
| 1 | country | R, from list | Business |
| 1 | stateRegion | O | Business |
| 1 | industry | R, from list | Business |
| 1 | businessDomain | O | Business |
| 1 | employees | R, band | Business |
| 1 | yearsInOperation | R, band | Business |
| 2 | dataTypes | R, multiple | Business |
| 2 | description | R, 40–4000 characters | **May contain confidential detail** |
| 2 | volume | R | Business |
| 2 | dateRange | R | Business |
| 2 | formats | R, multiple | Business |
| 2 | updateFrequency | R | Business |
| 2 | generationMethod | R, up to 2000 characters | **May contain confidential detail** |
| 3 | ownsData, authorityToSell, personalInfo, confidentialThirdParty, previouslyLicensed, contractualRestrictions, availableExclusively, exclusivityInterest, commercialArrangement | R, choices | Commercially sensitive |
| 3 | documentationLinks | O | May link to confidential material |
| 3 | comments | O | Free text |
| 3 | consent | R, checkbox | — |
| 3 | submissionTerms | R, checkbox | — |
| — | companyFax | Hidden honeypot | — |

### B. Data evaluation — `kind=evaluation`

| Field | Rule |
|---|---|
| fullName | R |
| company | R |
| email | R, BE |
| website | O |
| country | R |
| industry | R |
| dataCategory | R |
| volume | R |
| period | R |
| format | R |
| description | R, 30–4000 characters |
| rightsConfirmation | R |
| existingLicensing | R |
| preferredContact | R |
| phone | O, tel |
| consent | R |
| companyFax | Honeypot |

### C. Data partner — `kind=partner`

| Field | Rule |
|---|---|
| organisation | R |
| contactPerson | R |
| email | R (free webmail allowed) |
| country | R |
| website | O |
| partnerCategory | R |
| sourcingCapability | R |
| collectionCapacity | O |
| modalities | R |
| languages | O |
| qualityAssurance | O |
| consentRightsProcesses | R |
| securityMeasures | O |
| experience | O |
| additional | O |
| consent | R |

### D. AI developer (buyer) — `kind=ai-developer`

| Field | Rule |
|---|---|
| fullName | R |
| email | R, BE |
| organisation | R |
| role | O |
| website | O |
| country | R |
| modalities | R |
| domains | O |
| requirements | R, 30–4000 characters |
| volume | O |
| timeline | R |
| licensingModel | R |
| consent | R |

### E. Contact — `kind=contact`

| Field | Rule |
|---|---|
| fullName | R |
| email | R (free webmail allowed) |
| phone | O |
| organisation | O |
| country | O |
| topic | R |
| message | R, 10–3000 characters |
| consent | R |

## 3. Validation and security (observed)

- The **same Zod schema** runs in the browser and on the server, so client and server rules can't drift apart.
- **Request checks:** same-origin `Origin` check (plus `ALLOWED_ORIGINS`), JSON only, 48 KB body limit, **parameterised SQL**, HTML-escaped emails.
- **Honeypot field** `companyFax`. When it's filled in, the Worker returns a fake success and stores nothing.
- **Rate limit:** 6 submissions per hour per hashed IP, across all forms.
- **IP addresses are never stored in clear.** `IP_SALT` is a Worker secret; if it's unset, the default salt `"muffin-data"` is used. **Recommendation:** confirm `IP_SALT` is set in production.
- **No secrets in client code.** The front end calls only same-origin `/api`. The Resend key and IP salt are Worker secrets.

## 4. Duplicate submissions

- There is no explicit de-duplication.
- The submit button is disabled while sending, which prevents accidental double-clicks.
- The rate limit caps repeats at 6 per hour per network.
- An identical resubmission creates a second row and a second pair of emails.
- **Proposal (optional):** reject an identical `(kind, email, payload hash)` within 10 minutes. See the migration proposal.

## 5. Notification and follow-up workflow

- **Team email:** to `MAIL_TO` (hello@muffindata.online), `Reply-To` set to the submitter, containing **all submitted fields**.
- **Acknowledgement:** to the submitter, with the reference. Sell and Evaluation acknowledgements say "an enquiry is not a sale…".
- `email_notified` is set when the team email succeeds.
- The `status` column exists (`new | reviewing | nda | evaluating | proposal | agreed | declined | closed`), but there is **no admin interface**. Status changes require D1 queries.
- **Personal data in email:** full submissions, including names, phone numbers and data descriptions, sit in the team mailbox and the email provider's logs. These copies fall outside any D1 retention rule.

## 6. Retention and deletion

- The live Privacy Policy says submissions are kept "generally no longer than 24 months after our last meaningful contact".
- **Gap:** nothing in the code deletes or anonymises old rows. The legacy tables are also never purged.
- Deletion requests currently require manual D1 queries **and** manual removal from the mailbox.
- **Proposal:** a scheduled purge job (Worker Cron Trigger) and a documented manual deletion procedure. See `DATABASE_MIGRATION_PROPOSAL.md`. Founder approval and a lawyer-confirmed retention period are needed first.

## 7. Data-minimisation observations (for founder decision)

1. **Sell form: phone and designation are required.** Consider making them optional. Business email plus company is usually enough for a first contact.
2. **Free-text fields** (description, generationMethod, comments, requirements, message) are long. Tell users explicitly in the field hints not to include personal data, confidential records or credentials. The page notices say this; the field hints could repeat it.
3. **`documentationLinks`** could point to confidential files. Consider removing it, or adding the hint "public documentation only".
4. **User agent** is stored for every submission. Confirm it's needed, since the hashed IP already supports rate limiting.
5. **Consent checkbox wording** says the user consents to use "to evaluate my request and contact me". It should not be treated as consent for any other purpose.

## 8. Analytics and forms

- No form value is ever sent to GA4.
- Only `form_type` and `page_path` are sent, and only after consent.
- See `GA4_IMPLEMENTATION_GUIDE.md` and `GA4_CONSENT_TEST_RESULTS.md`.
