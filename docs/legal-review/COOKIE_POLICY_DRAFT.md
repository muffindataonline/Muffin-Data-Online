# Cookie Policy — DRAFT for founder and lawyer review

> **Not published. Not legal advice.** This draft replaces the live Cookie Policy (`src/pages/legal/CookiePolicy.jsx`) only after review. Publish it **before** setting `VITE_GA_MEASUREMENT_ID`. Items marked **[Q#]** are open questions listed in `LEGAL_QUESTIONS_FOR_COUNSEL.md`.

---

## Cookie Policy

*Last updated: [date of publication]*

This policy explains how muffindata.online ("the Website"), operated by **[legal entity name — Q1]**, uses cookies and similar technologies, and how you can control them.

### 1. What cookies and similar technologies are

Cookies are small text files a website stores in your browser. Similar technologies include browser storage (such as localStorage), which keeps information on your device. In this policy, "cookies" covers both.

### 2. The categories we use

| Category | Used for | Can you switch it off? |
|---|---|---|
| **Strictly necessary** | Keeping the Website secure and working, protecting our forms against abuse, and remembering your cookie choice. | No. The Website needs these to function. |
| **Analytics (optional)** | Google Analytics 4, to understand in aggregate how the Website is used. | Yes. Off unless you choose to allow it. |

We do **not** use advertising, remarketing, social-media or cross-site tracking cookies.

### 3. Strictly necessary items

| Name | Provider | Purpose | Duration |
|---|---|---|---|
| `md-consent` (browser storage, not a cookie) | Muffin Data | Records whether you allowed analytics, and when | Until you clear your browser storage or change your choice |
| Security mechanisms | Cloudflare (hosting and security provider) | Protecting the Website against bots and abuse | Set by Cloudflare **[Q5: confirm whether any Cloudflare cookie is set for this site, e.g. `__cf_bm`, and its duration]** |

### 4. Analytics: Google Analytics 4 (only with your permission)

If you choose **Accept analytics**, we load Google Analytics 4, a service provided by Google. We use it to see, in aggregate:

- which pages are visited and how visitors move between them
- whether our enquiry forms are started or submitted
- whether contact or email links are clicked

**What Google may collect:**

- pages viewed
- approximate location derived from your IP address
- device, browser and operating-system type
- referring website
- a randomly generated identifier stored in cookies

**What we never send to Google:**

- your name, email address or phone number
- your company details
- anything you type into a form

| Cookie | Provider | Purpose | Duration |
|---|---|---|---|
| `_ga` | Google | Distinguishes visitors for aggregated statistics | Up to 2 years (Google's default) **[Q6: confirm the retention and cookie settings chosen in GA4]** |
| `_ga_<container-id>` | Google | Maintains session state for statistics | Up to 2 years (Google's default) |

We have configured Google Analytics with **Google signals and advertising features switched off**. Google processes this information under its own terms. See [How Google uses information from sites that use its services](https://policies.google.com/technologies/partner-sites) and [Google's Privacy Policy](https://policies.google.com/privacy).

Google may process data on servers outside your country, including in the United States. **[Q7: transfer mechanism and disclosure wording for India, US, Canada]**

### 5. Your choices

- **First visit:** you can choose **Accept analytics**, **Reject analytics** or **Customize**. Analytics stays off unless you accept.
- **Changing your mind:** select **Cookie settings** at the bottom of any page. Withdrawing consent stops further analytics collection and deletes the Google Analytics cookies we can access.
- **Browser controls:** you can also block or delete cookies in your browser settings, or use Google's [opt-out browser add-on](https://tools.google.com/dlpage/gaoptout).

Rejecting analytics does not affect your ability to use the Website or submit an enquiry.

### 6. Changes

If we change how we use cookies, we will update this policy and, where required, ask for your choice again.

### 7. Contact

Questions about cookies or privacy: **hello@muffindata.online** **[Q3: confirm whether a dedicated privacy contact or Grievance Officer name is required]**.

---

## Cookie banner notice (implemented in code; wording for review)

> **Your cookie choices** — We use strictly necessary storage to run this site. With your permission, we'd also like to use Google Analytics to understand how the site is used. Analytics stays off unless you accept, and you can change your choice at any time. *Cookie Policy*
> [Reject analytics] [Customize] [Accept analytics]

## Cookie preferences description (implemented in code; wording for review)

- **Strictly necessary — Always on.** Needed for the site to work and stay secure. For example, remembering this cookie choice and protecting forms against abuse. These cannot be switched off.
- **Analytics (Google Analytics 4) — Off unless you switch it on.** Helps us understand which pages are visited and whether forms are started or submitted, using aggregated statistics. We never send form contents, names, email addresses or phone numbers to Google.

**Reviewer questions on the banner:**

- **[Q8]** Is a single opt-in banner shown worldwide appropriate, or should behaviour differ by region (e.g. India, US states, Canada/Quebec)?
- **[Q9]** Is localStorage an acceptable way to record consent, or is server-side logging of consent required?
