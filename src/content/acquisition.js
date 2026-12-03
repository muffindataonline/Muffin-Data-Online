/**
 * Shared acquisition content: process, value factors, exclusivity terms,
 * eligibility rules and data categories. Used across several pages so the
 * wording stays consistent with the FAQ and the Data Submission Terms.
 */

/** Seven-stage process (/how-it-works, home). */
export const STAGES = [
  { t: "Submit your data details", d: "Tell us about your company and the data asset: what it is, how it was generated, its volume, format and date range, and what rights you hold. Descriptions only — no raw personal or confidential data.", docs: ["Sell Your Data form", "Optional schema or data dictionary"] },
  { t: "Initial eligibility review", d: "We check whether the dataset fits our acquisition interests and whether there are obvious legal or commercial barriers. We tell you if it isn't a fit.", docs: ["Follow-up questions", "Short call where useful"] },
  { t: "Ownership and rights assessment", d: "We assess source, provenance, ownership, licences, consent, confidentiality, personal and sensitive information, copyright, contractual and geographic restrictions.", docs: ["Mutual NDA", "Data Ownership & Rights Declaration", "Relevant contracts or licences"] },
  { t: "Technical and commercial evaluation", d: "We review structure, quality, completeness, uniqueness and preparation needs — usually from documentation and controlled samples shared under NDA — and assess commercial value.", docs: ["Dataset Evaluation Form", "Controlled sample under NDA"] },
  { t: "Purchase proposal", d: "Where the dataset meets our requirements, we issue a written purchase proposal setting out scope, price, structure (ownership or licence), exclusivity and conditions.", docs: ["Purchase Proposal"] },
  { t: "Contract and exclusivity agreement", d: "Both parties negotiate and sign a written Data Purchase Agreement — including 24-month exclusivity where agreed. Nothing is confirmed until it is signed by authorised representatives.", docs: ["Data Purchase Agreement", "Exclusivity terms where agreed", "Data Processing & Security Schedule"] },
  { t: "Secure delivery and payment", d: "The agreed dataset is delivered through an approved secure process, checked against the agreed specification, and payment is made according to the signed agreement.", docs: ["Delivery & Acceptance Form", "Invoice per agreed schedule"] },
];

/** Why sell to Muffin Data (§14) — no claims of highest price. */
export const WHY_SELL = [
  { t: "Direct acquisition discussions", d: "Talk to the buyer directly, not a chain of intermediaries." },
  { t: "A company focused on business data", d: "Acquiring business data is what we do — not a side line." },
  { t: "Every industry considered", d: "From factories to clinics to call centres, we assess data on its merits." },
  { t: "Global submission eligibility", d: "Companies in every region can submit, subject to applicable law." },
  { t: "A structured evaluation", d: "Seven clear stages, with the documents each one needs." },
  { t: "Confidentiality where agreed", d: "Mutual NDAs before detailed samples are shared." },
  { t: "Clearly defined purchase terms", d: "Scope, price, payment and rights set out in writing." },
  { t: "Potential 24-month exclusive arrangements", d: "A defined, dataset-specific exclusivity option for qualifying purchases." },
  { t: "A dedicated point of contact", d: "One person to talk to throughout the evaluation." },
  { t: "Long-term relationships", d: "Opportunities to explore additional eligible data assets in the future." },
];

/** Value factors (§13) with plain-English explanations. */
export const VALUE_FACTORS = [
  ["Uniqueness", "Can the data be obtained elsewhere? Rare, hard-to-replicate data is worth more."],
  ["Industry relevance", "Does it reflect real work in a sector where AI is being actively developed?"],
  ["Data quality", "Accurate, consistent records with few errors cost less to prepare and are more useful."],
  ["Completeness", "Gaps, missing fields and broken links between records reduce value."],
  ["Volume", "Quantity matters, but only alongside quality and relevance — never on its own."],
  ["Historical depth", "Long histories show change over time and capture rare events."],
  ["Recency", "Recent data reflects current practice, tools and regulation."],
  ["Structure", "Well-organised, machine-readable data is easier to use than loose files."],
  ["Consistency", "Stable formats, identifiers and definitions over time make data far more usable."],
  ["Provenance", "A clear, documented origin builds confidence that the data was collected lawfully."],
  ["Rights and permissions", "Clean rights are essential. Uncertain rights can reduce value to zero."],
  ["Exclusivity", "Data the buyer can use exclusively is generally worth more than widely available data."],
  ["Geographic relevance", "Some regions are under-represented in AI data, increasing demand for them."],
  ["Language", "Non-English and multilingual data is often scarce and in demand."],
  ["Potential AI applications", "The more clearly a dataset supports an AI capability, the higher its potential value."],
  ["Preparation requirements", "Cleaning, de-identification and formatting cost time and money."],
  ["Delivery costs", "Secure transfer of large or complex datasets has real costs."],
  ["Buyer demand", "Market demand for particular data types changes over time."],
  ["Licensing restrictions", "Existing licences, contractual limits and permitted-use restrictions affect what can be offered."],
];

/** Data categories (/what-data-we-buy). Order matches DATA_CATEGORIES. */
export const DATA_TYPES = [
  { t: "Operational data", d: "Records of how a business runs day to day: schedules, work orders, approvals, handovers and exceptions.", e: ["Work-order histories", "Shift and scheduling records", "Approval workflows"] },
  { t: "Industrial data", d: "Machine, sensor, maintenance and quality records from production and industrial environments.", e: ["Sensor time-series", "Maintenance logs", "Inspection results"] },
  { t: "Financial & accounting data", d: "Business-owned financial workflows and, where legally authorised, de-identified transactional data.", e: ["Expense categorisation", "Invoice processing", "Reporting structures"] },
  { t: "Retail & commerce data", d: "Catalogues, inventory, order, returns and merchandising records.", e: ["Product attributes", "Stock movements", "Returns reasons"] },
  { t: "Customer-support workflows", d: "De-identified ticket histories, resolution processes and quality frameworks.", e: ["Ticket classification", "Resolution notes", "QA scorecards"] },
  { t: "Business process data", d: "Documented processes, SOPs and the records that show how they're followed.", e: ["SOP libraries", "Process maps", "Compliance checklists"] },
  { t: "Enterprise software data", d: "How people use complex business software, captured with appropriate authority.", e: ["Usage workflows", "Configuration records", "Product documentation"] },
  { t: "Research datasets", d: "Research data collected with appropriate consent, ethics approval and documentation.", e: ["Experimental results", "Survey datasets", "Lab records"] },
  { t: "Text & document datasets", d: "Company-authored documents, reports, templates and knowledge bases.", e: ["Technical reports", "Templates", "Knowledge-base articles"] },
  { t: "Speech & audio", d: "Recordings collected lawfully with the necessary consents.", e: ["Call-centre audio (consented)", "Dictation", "Domain-specific speech"] },
  { t: "Image & video", d: "Owned imagery and footage where all rights are held.", e: ["Inspection imagery", "Product photography", "Process video"] },
  { t: "Multilingual data", d: "Text or speech in under-represented languages and dialects.", e: ["Regional-language documents", "Bilingual records", "Localisation memories"] },
  { t: "Specialist data", d: "Rare, domain-specific records that are hard to find anywhere else.", e: ["Geological logs", "Voyage records", "Niche technical archives"] },
  { t: "AI workflow & evaluation data", d: "Records of expert task completion useful for training and testing AI agents.", e: ["Task demonstrations", "Graded outputs", "Benchmark-style test cases"] },
];

/** Eligibility & things requiring special care (§9). */
export const SPECIAL_CARE = [
  "Customer messages", "WhatsApp conversations", "Client financial records", "Medical records", "Employee information",
  "Personal financial data", "Third-party copyrighted documents", "Confidential business records", "Government or restricted records", "Licensed third-party content",
];
export const EVALUATION_CHECKS = [
  "Source", "Provenance", "Ownership", "Licensing rights", "Consent where required", "Confidentiality", "Personal information",
  "Sensitive information", "Copyright", "Contractual restrictions", "Geographic restrictions", "Security", "Intended use",
];
export const NEVER_ACQUIRE = [
  "Payment card numbers, bank account credentials or passwords",
  "Government identification numbers",
  "Classified, export-controlled or security-restricted information",
  "Data obtained unlawfully, by scraping in breach of terms, or without authority",
  "Identifiable children's data",
  "Data the seller cannot show it has the right to provide",
];

/** Statements the site must make clearly (§18). */
export const KEY_STATEMENTS = [
  "Only eligible data assets will be considered.",
  "The seller must have appropriate rights and authority.",
  "Personal data requires applicable legal review.",
  "Sensitive information requires additional safeguards.",
  "Third-party contractual restrictions must be disclosed.",
  "Data submissions are not automatically accepted.",
  "An enquiry does not constitute a purchase agreement.",
  "Exclusivity starts only under the signed purchase agreement.",
  "Payment terms are defined by the individual purchase contract.",
];

/** Exclusivity — agreement terms (§8). */
export const EXCLUSIVITY_TERMS = [
  "The exact dataset being purchased",
  "The specific files, records, versions and time periods covered",
  "Whether the seller transfers ownership or grants an exclusive licence",
  "The 24-month exclusivity period",
  "The date on which exclusivity begins",
  "The agreed purchase price",
  "Payment schedule and conditions",
  "Seller's ownership and authority warranties",
  "Confidentiality obligations",
  "Data protection responsibilities",
  "Permitted uses by Muffin Data",
  "Restrictions on the seller's future resale or licensing",
  "Treatment of updates and newly created data",
  "Existing licences and previous commitments",
  "Third-party rights",
  "Breach and remedies",
  "Termination conditions",
  "Governing law and dispute resolution",
  "Return, deletion or retention obligations where applicable",
  "Any agreed exceptions",
];
export const EXCLUSIVITY_CONDITIONS = [
  "Muffin Data has approved the opportunity",
  "The dataset is clearly identified",
  "The parties have negotiated the commercial terms",
  "The seller has authority to grant the agreed rights",
  "The agreement is signed by authorised representatives",
  "The contractual conditions for commencement have been met",
];
export const EXCLUSIVITY_DISTINCTIONS = [
  { k: "A", t: "Exclusivity", d: "The seller cannot provide the same purchased dataset to competing buyers during the agreed period." },
  { k: "B", t: "Ownership", d: "The agreement states expressly whether Muffin Data receives ownership or an exclusive licence." },
  { k: "C", t: "Future data", d: "New data created after the sale is not covered unless the agreement specifically includes it." },
  { k: "D", t: "Existing obligations", d: "Previous licences, legal obligations, third-party rights and mandatory disclosures are disclosed and addressed." },
  { k: "E", t: "Seller's retained rights", d: "Your underlying know-how, general business processes, independently generated information and non-covered data stay yours, as defined in the agreement." },
];

/** Regions for /global-data-acquisition. */
export const REGION_NOTES = [
  { r: "North America", n: "United States and Canada — state, provincial and sector privacy rules (e.g. HIPAA, GLBA, CCPA) assessed case by case." },
  { r: "South America", n: "Including Brazil's LGPD and other national data protection laws." },
  { r: "Europe", n: "GDPR, the EU Data Act and sector rules; international transfer mechanisms where data leaves the EEA." },
  { r: "United Kingdom", n: "UK GDPR and the Data Protection Act 2018, plus UK transfer rules." },
  { r: "Middle East", n: "Including UAE, Saudi Arabia, Qatar and Israel — national and free-zone data laws, and localisation requirements." },
  { r: "Africa", n: "Including Nigeria, Kenya, South Africa (POPIA) and Egypt — national data protection frameworks." },
  { r: "South Asia", n: "Including India's DPDP Act, and laws in Sri Lanka, Bangladesh and Pakistan." },
  { r: "East Asia", n: "Including Japan (APPI), South Korea (PIPA) and China (PIPL), which has strict cross-border transfer rules." },
  { r: "Southeast Asia", n: "Including Singapore, Indonesia, Vietnam, Thailand, Malaysia and the Philippines." },
  { r: "Central Asia", n: "Including Kazakhstan and Uzbekistan, where data localisation may apply." },
  { r: "Australia & Oceania", n: "Australia's Privacy Act, New Zealand's Privacy Act 2020 and Pacific nations." },
];
