# Privacy Policy — DRAFT for founder and lawyer review

> **Not published. Not legal advice.** This draft is based on the live Privacy Policy (`src/pages/legal/Privacy.jsx`).
>
> - **Additions** (analytics, consent, regional sections) are marked **[NEW]**.
> - **Statements carried over that need confirmation** are marked **[CONFIRM]**.
> - **Open questions** are marked **[Q#]** and listed in `LEGAL_QUESTIONS_FOR_COUNSEL.md`.
>
> Nothing here states a legal entity, address, privacy officer, legal basis or retention period that the founder has not confirmed.

---

## Privacy Policy

*Last updated: [date]*

This Privacy Policy explains how **[legal entity name — Q1]**, trading as Muffin Data ("we", "us"), collects, uses, shares and protects personal information when you visit muffindata.online, submit a form or contact us.

- Registered address: **[Q2]**
- Contact: **hello@muffindata.online**

### 1. Scope

This policy covers personal information we receive through this website:

- the Sell Your Data, Data Evaluation, Data Partner, AI Developer and Contact forms
- email correspondence
- **[NEW]** website analytics, where you allow it

It does not cover datasets acquired under a signed agreement. Those are governed by that agreement.

### 2. Information we collect

**Information you give us:**

- **Contact details:** name, designation, business email and phone number.
- **Organisation details:** company, website, country and region, industry, size and years in operation.
- **Descriptions of data assets:** your answers about ownership, authority, personal information, restrictions, prior licensing and exclusivity.
- Partner or AI-developer requirements.
- Anything you include in a message.

**Collected automatically:**

- A one-way hash of your IP address, used for rate-limiting.
- Your browser user agent, stored with your submission.
- Request logs processed by our hosting provider for security and reliability.
- **[CONFIRM]** Cloudflare log retention **[Q5]**.

**[NEW] Analytics, only with your consent:** if you accept analytics, Google Analytics 4 collects:

- pages viewed
- approximate location derived from your IP address
- device and browser information
- referrer
- a random identifier
- whether our forms are started or submitted, and whether contact or email links are clicked

We never send names, email addresses, phone numbers, company details or form contents to Google Analytics. See our Cookie Policy.

**Please do not submit raw datasets, client files, credentials or other people's personal data through this website.**

### 3. Why we use your information

- To evaluate and respond to your submission or enquiry.
- To manage any resulting NDA, proposal or agreement.
- To send emails you asked for, such as confirmations.
- To keep the website secure and prevent abuse.
- **[NEW]** With your consent, to understand how the website is used and improve it.
- To comply with legal obligations.

**Grounds for processing:** **[Q10 — counsel to confirm the grounds to state for each region]**. The live policy currently refers to consent, steps taken at your request before a contract, legitimate interests and legal obligations.

We do not sell your personal information. We do not use it for unrelated marketing without separate consent.

### 4. Who we share it with

**Service providers, under confidentiality and security obligations:**

- Cloudflare (hosting, database and security)
- our transactional email provider, **[CONFIRM name — currently Resend per the codebase]**
- **[NEW]** Google (analytics), only if you accept analytics

We may also disclose information where required by law. We do not share your submission with prospective data buyers without your agreement.

### 5. International transfers

Our providers may process data outside your country, including in the United States. **[Q7 — transfer mechanism and wording for India (DPDP Act / Rules), Canada (PIPEDA, Quebec Law 25) and other regions]**

### 6. Retention

**[CONFIRM — Q11]** The live policy says submissions are kept "generally no longer than 24 months after our last meaningful contact". There is **currently no automated deletion** in the system. Either confirm and implement this period (see `DATABASE_MIGRATION_PROPOSAL.md`) or change the statement.

**[NEW]** Analytics data is retained in Google Analytics for **[Q6 — retention period set in GA4]**.

### 7. Security

We use reasonable safeguards: HTTPS, access-controlled storage, hashed IP addresses and limited access. No method is completely secure. **[CONFIRM]** Breach-notification wording **[Q12]**.

### 8. Your choices and rights

**[NEW] Analytics consent:** you can accept or reject analytics, and change your choice at any time via **Cookie settings** in the website footer. Withdrawing consent stops further analytics collection.

**Depending on where you live, you may have rights to:**

- access, correct, update or delete your personal information
- withdraw consent
- nominate someone to exercise your rights
- object to or restrict processing
- complain to a regulator

To exercise a right, email hello@muffindata.online.

**[NEW] Regional sections — wording to be drafted by counsel:**

- **India:** rights and grievance redressal under the Digital Personal Data Protection Act, 2023 and the DPDP Rules, 2025 as in force at the time of review. Includes Data Protection Board of India escalation. **[Q13]**
- **United States:** any state-law disclosures required for our actual operations, such as categories collected, purposes, "sale/share" statements and rights requests. **[Q14]**
- **Canada:** PIPEDA and provincial law (e.g. Quebec), including the person responsible for personal information. **[Q15]**

### 9. Grievance or privacy contact

**[CONFIRM — Q3]** The live policy names a "Grievance Officer" reachable at hello@muffindata.online, with acknowledgement promptly and a resolution aim of 30 days. Confirm the officer's name or designation and whether these commitments can be met.

### 10. Children

This website is intended for businesses. We do not knowingly collect personal information from anyone under 18.

### 11. Changes

We will update this policy when our practices change.

### 12. Contact

**[legal entity name]** · **[address]** · hello@muffindata.online
