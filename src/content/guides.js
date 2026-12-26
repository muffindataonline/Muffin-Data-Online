/**
 * SEO guide pages (Nov 2026 SEO brief). Plain data — no JSX — so the build-time
 * prerenderer can read titles, descriptions and visible FAQs for JSON-LD.
 * One template renders them all: src/pages/Guide.jsx.
 *
 * Rules these pages follow: no guaranteed purchase, price, payment or ranking;
 * no invented clients, buyers, partners, certifications or offices; no request
 * for raw data at the enquiry stage. Exclusivity is never automatic.
 */

const ASSESS = { label: "Request a Data Assessment", to: "/get-a-data-evaluation" };

export const GUIDES = [
  // ───────────────────────────── AI data licensing ─────────────────────────────
  {
    path: "/sell-data-to-ai-companies",
    updated: "2026-12-13",
    crumb: "Sell data to AI companies",
    metaTitle: "Sell Company Data to AI Companies | Muffin Data",
    metaDescription: "Sell or license your company's operational data for AI training: how it works, what AI developers look for, the legal checks, and how to start.",
    eyebrow: "Sell data to AI companies",
    title: "Sell Your Company's Data",
    titleAccent: "for AI Training.",
    intro: [
      "AI developers need real operational records — how work is actually done inside companies — and most of it has never been published. Muffin Data buys eligible business datasets from the companies that own them and supplies them, under written agreements, to AI developers and other qualified data buyers.",
      "You deal with one buyer, agree scope, price and any exclusivity in writing, and your original systems are never touched. We evaluate eligible datasets from companies in the United States, India and worldwide.",
    ],
    cta: ASSESS,
    sections: [
      {
        eyebrow: "Why business records matter",
        title: "AI learns from the web. Real work happens inside companies.",
        paras: [
          "Most public training material describes the world from the outside. Operational records show the inside: how a support ticket is escalated and resolved, how a maintenance fault is diagnosed, how an invoice moves through approval, how a procedure is written and then revised.",
          "That sequence — a problem, the steps taken and the outcome — is hard to simulate and rarely published. Where a company has the right to share it, and where people and confidential information are properly protected, it may be useful for AI research, evaluation and development.",
        ],
        links: [["Why AI developers need real business data", "/insights/why-ai-developers-need-business-data"]],
      },
      {
        eyebrow: "How it works",
        title: "From first description to payment.",
        cards: [
          { t: "1. Describe the dataset", d: "Category, approximate volume, time period, format and your rights position. No files at this stage." },
          { t: "2. Initial review", d: "We check whether the category fits current demand and whether a sale or licence looks possible at all." },
          { t: "3. Rights and privacy review", d: "Ownership, contracts, personal information, third-party content and the laws that apply are assessed and documented." },
          { t: "4. Written proposal", d: "Scope, structure (sale or licence), price, permitted uses and any exclusivity are set out in a signed agreement." },
          { t: "5. Secure delivery", d: "An approved, de-identified copy is delivered through a secure process. Your live systems stay where they are." },
          { t: "6. Payment", d: "Paid as the agreement sets out. The dataset may then be supplied to AI developers for the permitted uses only." },
        ],
        links: [["The full process", "/how-it-works"], ["Our purchase policy", "/data-acquisition-policy"]],
        bg: "paper",
      },
      {
        eyebrow: "Categories we evaluate",
        title: "Types of data AI developers may find useful.",
        list: [
          "Technical support and issue-resolution workflows",
          "Operational histories and process event logs",
          "Manufacturing, maintenance and quality events",
          "Internal procedures, SOPs and structured knowledge bases",
          "Structured business records with clear schemas",
          "Specialist documentation in a defined domain or language",
        ],
        cols: 2,
        cards: [
          {
            t: "Operational business data",
            d: "Describe which systems hold your company’s records and how they connect. A CRM export linked to support tickets and billing workflow events can show how a request moved from intake to resolution. Include approximate record counts and dates in your description.",
          },
          {
            t: "Financial and accounting workflows",
            d: "Describe company-owned workflows such as invoice approvals, expense categorisation and reconciliation, including the steps and outcomes they capture. Leave customer financial records and personal information out of your enquiry.",
          },
          {
            t: "Commercial CAD and CAM files",
            d: "If you are considering licensing original engineering designs, note the native file formats, revision history and who owns the drawings and any embedded components. Check customer and supplier agreements for restrictions before including any files in a proposed dataset.",
          },
          {
            t: "Records from a business winding down",
            d: "List which operational records are still accessible, the years covered and who has authority to decide what can be shared. Start with an inventory of the records and any known retention requirements.",
          },
        ],
        note: "These are categories we assess, not a list of datasets already approved for purchase or licensing.",
        links: [["Data categories we review", "/what-data-we-buy"], ["Industries", "/industries"], ["Selling data when closing a business", "/insights/selling-data-when-closing-a-business"]],
      },
      {
        eyebrow: "Not every dataset fits",
        title: "We don't assume business data is suitable for AI use.",
        paras: [
          "A potential opportunity must be assessed for rights, confidentiality, privacy, sensitivity, provenance, quality, permitted use and buyer requirements. Some datasets cannot be offered at all; others can be offered only after significant preparation, or only for narrow purposes.",
        ],
        bg: "paper",
      },
      {
        eyebrow: "What makes a dataset worth discussing",
        title: "Signals we look for in an initial description.",
        list: [
          "Clear provenance and documented authority to license or sell",
          "A useful time range, sufficient volume and consistent structure",
          "Meaningful context, labels, metadata or workflow sequence where available",
          "Known data dictionaries, schemas, formats and quality limitations",
          "A clear understanding of personal information, third-party content and contractual restrictions",
        ],
      },
      {
        eyebrow: "How to start",
        title: "Start with a description — not a file transfer.",
        paras: [
          "Tell us the category, approximate volume, time period, format and your rights position. If there is a potential fit, the next steps and safeguards are discussed — and documented — before any data is transferred.",
          "Please don't send raw files, customer records, employee records, credentials or confidential documents through the enquiry form.",
        ],
        links: [["How the process works", "/how-it-works"], ["Trust & governance", "/trust-governance"]],
        bg: "paper",
      },
      {
        eyebrow: "Your options",
        title: "Sell to a buyer, license to a lab, or list on a marketplace?",
        cards: [
          { t: "Sell to a direct acquirer", d: "One counterparty evaluates, buys and pays. Terms, permitted uses and exclusivity are fixed in one written agreement. This is how Muffin Data works." },
          { t: "License to an AI lab directly", d: "Large labs usually negotiate with major content owners. Few run open applications for smaller companies." },
          { t: "List on a marketplace", d: "You package and list the data; buyers license it. Pricing, preparation and buyer vetting are often left to you." },
          { t: "Use a referral service", d: "An intermediary introduces you to buyers, usually for a fee. Ask who pays them and what they share about you." },
        ],
        links: [["Compare data buying companies", "/data-buying-companies"]],
      },
      {
        eyebrow: "Is it legal?",
        title: "Selling company data for AI training is possible — if you hold the rights.",
        list: [
          "The data must be yours, or you must be authorized to sell or license it",
          "Customer, vendor and employee contracts may restrict secondary use",
          "Personal information must be removed or have a lawful basis under privacy law (for example the GDPR, CCPA/CPRA or India's DPDP Act)",
          "Copyright in documents, code and content you did not create stays with its owner",
          "Sector rules — health, finance, education, legal — can add further limits",
        ],
        note: "Examples of what is assessed — not legal advice. Take independent advice for your situation.",
        links: [["Data rights before you sell", "/insights/data-rights-before-you-sell"], ["US data protection considerations", "/us-data-protection"]],
        bg: "paper",
      },
    ],
    faqs: [
      { q: "Do AI companies buy business data directly from companies?", a: "Some AI developers source data directly; many work through specialist data providers. Muffin Data evaluates eligible datasets from data owners and, where an opportunity proceeds, agrees the scope, rights and permitted uses in writing. Buyer identities are not listed on this site." },
      { q: "Will my data be used to train AI models?", a: "Only if that use is permitted under the written agreement for the specific dataset. Permitted uses, onward licensing and any restrictions are defined before transfer — never assumed." },
      { q: "Is de-identified data automatically safe to license?", a: "No. Removing names does not by itself make a dataset unrestricted. Contractual limits, re-identification risk, confidentiality and applicable law all still need to be reviewed." },
      { q: "Does an enquiry guarantee a purchase or licence?", a: "No. Submission begins an assessment and does not guarantee acceptance, valuation, purchase, licensing or payment." },
      { q: "How much do AI companies pay for company data?", a: "There are no standard prices. Value depends on rights, uniqueness, quality, volume, permitted uses and exclusivity. Muffin Data does not publish fixed prices; any offer is set out in a written proposal after review." },
      { q: "Can I sell data from a company that has closed down?", a: "Often yes, if whoever now controls the company's assets — owners, a liquidator or an acquirer — holds the rights and the data can be shared lawfully. Don't delete records before considering their value." },
    ],
    related: [["Selling data when closing a business", "/insights/selling-data-when-closing-a-business"], ["Monetize business data", "/monetize-business-data"], ["Top paying companies for data", "/top-paying-companies-for-data"]],
  },

  // ───────────────────────────── Monetize business data ─────────────────────────────
  {
    path: "/monetize-business-data",
    crumb: "Monetize business data",
    metaTitle: "Monetize Your Company's Historical Data | Muffin Data",
    metaDescription: "Review whether historical business records your company owns or controls could support a data sale or licensing opportunity with Muffin Data.",
    eyebrow: "Business data monetization",
    title: "Explore the Commercial Potential",
    titleAccent: "of Your Company's Historical Data.",
    intro: [
      "Many organizations retain years of operational information across business software, document systems and internal workflows. Some records may have value beyond their original business purpose — but only where the organization has the right to use and license them.",
    ],
    cta: { ...ASSESS, label: "Request a Historical Data Assessment" },
    sections: [
      {
        eyebrow: "What we assess",
        title: "Is a defined dataset suitable for a sale or licensing discussion?",
        paras: [
          "Muffin Data helps assess whether a defined dataset may be suitable for a commercial acquisition or licensing discussion. We consider its subject, date range, volume, structure, quality, provenance, restrictions and potential market demand.",
        ],
        list: ["Subject and industry", "Date range and continuity", "Approximate volume", "Structure and format", "Quality and completeness", "Provenance and ownership", "Contractual and legal restrictions", "Potential market demand"],
        cols: 2,
      },
      {
        eyebrow: "Ways data can be monetized",
        title: "Sale, licence or nothing at all — it depends on the data.",
        cards: [
          { t: "Outright purchase", d: "Ownership of a defined dataset transfers under a written purchase agreement, where the seller has the rights to transfer it." },
          { t: "Licence", d: "The data owner keeps ownership and grants defined rights to use a specific dataset, for agreed purposes and a defined term." },
          { t: "Exclusive arrangement", d: "Only where expressly agreed in a written contract that defines the dataset, version, rights, scope, territory and term. Never automatic." },
          { t: "Not suitable", d: "Some datasets cannot be offered because of privacy, confidentiality, contracts or quality. We will tell you if that is the case." },
        ],
        bg: "paper",
        links: [["Our purchase policy", "/data-acquisition-policy"], ["Exclusivity explained", "/exclusivity-agreement"]],
      },
      {
        eyebrow: "Stored isn't the same as transferable",
        title: "Holding data does not automatically give you the right to sell it.",
        paras: [
          "A dataset is not automatically transferable simply because it is stored by your company. Customer agreements, employee privacy, vendor terms, intellectual property, confidentiality and regulatory obligations must be considered.",
          "Owning the device, software account, database or premises does not automatically grant rights over every record stored there. Software-provider terms, client contracts and data-processing agreements often limit what a company can do with information it holds.",
        ],
      },
      {
        eyebrow: "Readiness checklist",
        title: "Questions to answer before you enquire.",
        list: [
          "Who owns the dataset, and who has authority to sign for it?",
          "How was the data collected, and under which notices or agreements?",
          "Does it contain personal, sensitive or regulated information?",
          "Do customer, vendor or partner contracts restrict its use?",
          "Has any part of it already been licensed or shared?",
          "Which systems hold it, in what formats, and over what dates?",
        ],
        bg: "paper",
        note: "You don't need every answer to start — a high-level description is enough for an initial assessment.",
      },
    ],
    faqs: [
      { q: "Can old or archived business data still have value?", a: "Sometimes. Long, consistent operational histories can be useful precisely because they are hard to recreate. Value still depends on rights, quality, structure and demand, and some archives will not qualify." },
      { q: "How is the price determined?", a: "A commercial proposal depends on scope, quality, uniqueness, provenance, permitted uses, demand, preparation requirements and agreed rights. An enquiry does not guarantee a valuation or offer." },
      { q: "Do we need to prepare or clean the data first?", a: "No. Start with a description. Preparation requirements are discussed only if there is a potential fit, and are set out in writing." },
    ],
    related: [["Sell your data", "/sell-your-data"], ["Sell data to AI companies", "/sell-data-to-ai-companies"], ["Data buying companies guide", "/data-buying-companies"]],
  },

  // ───────────────────────────── US data protection ─────────────────────────────
  {
    path: "/us-data-protection",
    crumb: "US data protection",
    parent: ["Trust & governance", "/trust-governance"],
    metaTitle: "US Data Licensing & Privacy Safeguards | Muffin Data",
    metaDescription: "How Muffin Data evaluates dataset ownership, permissions, privacy, confidentiality and security before a potential data transaction with a US company.",
    eyebrow: "United States · responsible assessment",
    title: "Responsible Business Data Assessment",
    titleAccent: "for US Companies.",
    intro: [
      "A commercial data opportunity must begin with clear rights and responsible handling. Muffin Data's initial assessment is designed to understand a dataset without requiring the supplier to send raw records or grant system access.",
    ],
    cta: { ...ASSESS, label: "Ask About Our Assessment Process" },
    sections: [
      {
        eyebrow: "Before any transaction",
        title: "What the parties should establish first.",
        list: [
          "The dataset's provenance and how it was collected",
          "Ownership or licensing authority",
          "Contractual restrictions and permitted uses",
          "Any personal or sensitive information",
          "Confidentiality obligations to customers, vendors and partners",
          "Security requirements for any transfer",
          "Applicable cross-border transfer rules",
        ],
        cols: 2,
      },
      {
        eyebrow: "US legal landscape",
        title: "Rules that may apply to data from US companies.",
        paras: [
          "The United States has no single comprehensive federal privacy law. Instead, obligations depend on the type of data, the sector and the states involved. Examples of frameworks that may need to be considered include:",
        ],
        list: [
          "State comprehensive privacy laws — such as the California Consumer Privacy Act as amended by the CPRA, and similar laws in a growing number of other states",
          "HIPAA, for health information held by covered entities and their business associates",
          "The Gramm-Leach-Bliley Act (GLBA), for consumer financial information held by financial institutions",
          "FERPA, for education records, and COPPA, for children's online information",
          "Section 5 of the FTC Act, which covers unfair or deceptive data practices",
          "Federal rules restricting certain transfers of bulk sensitive personal data to countries of concern",
          "State data broker registration requirements, where they apply",
        ],
        note: "These are examples of what may be assessed, not a complete list, legal advice or a claim of compliance.",
        bg: "paper",
      },
      {
        eyebrow: "What not to send",
        title: "Never submit these through a general enquiry form.",
        list: [
          "Personal information about customers, employees or patients",
          "Regulated records (health, financial-account, education or children's data)",
          "Payment-card details, credentials or passwords",
          "Confidential customer files or privileged legal material",
          "Raw datasets or system exports",
        ],
        variant: "cross",
        paras: [
          "Any dataset containing personal or regulated information requires a separate legal and security assessment before further consideration.",
        ],
      },
      {
        eyebrow: "Written agreements",
        title: "Obligations are set out in writing — not implied.",
        paras: [
          "Any exclusivity, onward licensing, retention, deletion, security, payment or permitted-use obligations must be set out accurately in the relevant written agreement. Exclusivity is not automatic: it applies only where expressly agreed for a specific dataset.",
          "Muffin Data does not claim a US office or US-based operations. Enquiries from the United States are handled centrally by our team.",
          "This page is general information, not legal advice.",
        ],
        links: [["Trust & governance", "/trust-governance"], ["Global data acquisition", "/global-data-acquisition"], ["Privacy policy", "/privacy-policy"]],
        bg: "paper",
      },
    ],
    faqs: [
      { q: "Can customer or employee information be included?", a: "Do not submit personal or sensitive information for an initial assessment. Any proposed inclusion requires a separate review of legal authority, notices, permissions, privacy obligations and safeguards." },
      { q: "Do we need to give Muffin Data access to our systems?", a: "No. The initial assessment uses a high-level description only, and the enquiry stage never requires system access or credentials." },
      { q: "Does Muffin Data have a US office?", a: "No US office is claimed. Enquiries from US companies are handled centrally, and each opportunity is reviewed for the laws that apply to it." },
    ],
    related: [["Sell data to AI companies", "/sell-data-to-ai-companies"], ["Monetize business data", "/monetize-business-data"], ["Sell your data", "/sell-your-data"]],
  },

  // ───────────────────────────── Data buying companies (hub) ─────────────────────────────
  // Dec 2026: the Canada, North America and Worldwide pages were merged into this hub
  // (they shared 61–76% of their text) and 301 here. The USA page was restored on
  // 4 Dec 2026 as a distinct seller's guide; see the entry below.
  {
    path: "/data-buying-companies",
    updated: "2026-12-04",
    crumb: "Data buying companies",
    metaTitle: "Data Buying Companies: Who Buys Company Data | Muffin Data",
    metaDescription: "Who buys company data? A sourced directory of data buyers, AI data platforms and marketplaces, how to vet them, and the legal checks by region.",
    eyebrow: "Guide · data buyers",
    title: "Data Buying Companies:",
    titleAccent: "Who Buys Company Data, and How to Vet Them.",
    intro: [
      "If you are searching for companies that buy business data — in the United States, Canada, India or anywhere else — it helps to know that \"data buyer\" covers very different kinds of organization. Some buy datasets outright, some license them, some run marketplaces and some only refer you to others.",
      "This guide lists the buyers, platforms and intermediaries we could verify, classified by what each one publicly does, with sources and a last-verified date. It also explains how to vet a buyer and which legal checks apply in each region.",
    ],
    cta: ASSESS,
    sections: [
      {
        eyebrow: "Who buys company data?",
        title: "The main types of data buyer.",
        cards: [
          { t: "Direct data acquirers", d: "Evaluate your dataset and buy or license it themselves. You negotiate with the party that pays you." },
          { t: "AI developers and labs", d: "Source data for model training and evaluation. Large labs usually license through negotiated deals rather than open applications." },
          { t: "Licensing platforms and marketplaces", d: "List or package your data for third-party buyers. Prices may be set by you, the platform or the buyer, and the platform may not be the buyer itself." },
          { t: "Referral services and intermediaries", d: "Introduce you to buyers, usually for a fee or commission. Ask who pays them and how much information they pass on." },
          { t: "Data brokers", d: "Businesses that collect and resell information, often about people. Many jurisdictions regulate them specifically — they are usually sellers of data, not buyers of yours." },
          { t: "Data service vendors", d: "Annotation, collection and preparation companies that may commission or acquire data as part of a service." },
        ],
      },
      {
        eyebrow: "Sourced directory",
        title: "Data buyers, platforms and intermediaries we could verify.",
        paras: ["Entries are classified by what they publicly do, with the markets they say they serve. Global marketplaces are included because they accept providers internationally; check each one's current eligibility before sharing anything. Listing is not an endorsement."],
        directory: "all",
        bg: "paper",
      },
      {
        eyebrow: "How to vet a buyer",
        title: "Signs of a legitimate data buyer.",
        list: [
          "A real company identity, website and verifiable contact details",
          "A clear explanation of what data it considers — and what it won't",
          "Asks about ownership, provenance and permissions before price",
          "Starts with a description, not a demand for raw files or system access",
          "Puts scope, rights, permitted uses and payment terms in a written agreement",
          "Treats exclusivity as something agreed in writing, not assumed",
        ],
      },
      {
        eyebrow: "Warning signs",
        title: "Be cautious if a buyer…",
        list: [
          "Guarantees a price or payment before seeing any description of the data",
          "Asks for passwords, credentials or direct access to your systems",
          "Wants raw customer or employee records at the first contact",
          "Won't say how the data will be used or who may receive it",
          "Pressures you to sign quickly or skip legal review",
        ],
        variant: "cross",
        bg: "paper",
      },
      {
        eyebrow: "Questions to ask",
        title: "Before you sell or license, ask:",
        list: [
          "Do you buy the data yourselves, license it to others, or refer us?",
          "Are companies in our country and sector eligible?",
          "How do you assess rights, privacy and confidentiality?",
          "Who may receive the data, and for what permitted uses?",
          "Is exclusivity required — and if so, exactly what does it cover?",
          "How and when is payment made, and what is it conditional on?",
        ],
        cols: 2,
      },
      {
        eyebrow: "Legal checkpoints by region",
        title: "Same buyers, different rules.",
        cards: [
          { t: "United States", d: "Sector laws (HIPAA, GLBA, FERPA, COPPA), state privacy laws such as the CCPA as amended by the CPRA, and the Justice Department's bulk sensitive data rule. Our US seller's guide covers these in detail." },
          { t: "Canada", d: "PIPEDA federally; Quebec's private-sector law as amended by Law 25, and the Alberta and British Columbia acts, apply instead in many cases. Canadian regulators have published findings on personal information in AI training data." },
          { t: "India", d: "The Digital Personal Data Protection Act, 2023 and its Rules, possible restrictions on transfers to specified countries, and sector rules such as RBI payment-data storage requirements." },
          { t: "Australia", d: "The Privacy Act 1988 and the Australian Privacy Principles. APP 8 and section 16C mean an Australian organization can remain accountable for how an overseas recipient handles personal information it discloses." },
          { t: "United Kingdom", d: "The UK GDPR, the Data Protection Act 2018 and PECR, as amended by the Data (Use and Access) Act 2025, whose changes are being brought into force in stages. Transfers outside the UK need a lawful transfer mechanism." },
          { t: "EU / EEA", d: "The GDPR for any personal data, including its rules on international transfers, and the EU Data Act, which has applied since 12 September 2025 and governs access to and sharing of data from connected products." },
          { t: "Cross-border deals", d: "Agree which law governs the contract, where the data will be stored and who may receive it — before anything is transferred." },
        ],
        note: "Examples of what may need review — not legal advice or a complete list. Non-personal, company-owned operational data is usually the simplest starting point.",
        links: [["US seller's guide", "/data-buying-companies-usa"], ["India guide", "/data-buying-companies-india"], ["US data protection considerations", "/us-data-protection"], ["Global data acquisition", "/global-data-acquisition"]],
        bg: "paper",
      },
      {
        eyebrow: "Eligibility",
        title: "Many \"we buy your data\" programmes only cover some countries.",
        paras: [
          "Several supplier-facing programmes publicly focus on particular markets. For example, Mode states its strongest fit is teams primarily based in the US, and DataMine lists eligibility as the US, Canada and other Western English-speaking countries. Read each programme's eligibility criteria before sharing any information.",
          "Muffin Data accepts enquiries from companies worldwide, subject to applicable law and commercial feasibility. Listing a country does not mean Muffin Data has an office there; enquiries are handled centrally. An enquiry is not a promise to buy.",
        ],
      },
      {
        eyebrow: "Comparing buyers and prices",
        title: "Why there is no reliable \"top-paying\" list.",
        paras: [
          "Most data deals are negotiated privately. Published rates, where they exist, are rarely comparable: some programmes publish headline payout ranges or per-employee estimates, which are the companies' own illustrative statements; others are media reports of individual licences. Final terms depend on rights, quality, scope and demand, and are agreed in writing.",
          "Requirements also change over time, so check a buyer's current terms directly before relying on them.",
        ],
        links: [["What is public about data payments", "/top-paying-companies-for-data"]],
        bg: "paper",
      },
      {
        eyebrow: "Company profile",
        title: "Where Muffin Data fits.",
        paras: [
          "Muffin Data is a direct data acquirer. It evaluates eligible business datasets that companies own or are authorized to provide and, where a dataset qualifies, buys it — or takes a licence — under a signed written agreement that sets the scope, price and any exclusivity. Acquired datasets may then be supplied, under written agreements, to AI developers and other qualified data buyers for permitted uses.",
          "Muffin Data considers submissions from companies worldwide, subject to applicable law. An enquiry is not a promise to buy, and inclusion of any company in this guide is not an endorsement.",
        ],
        links: [["About Muffin Data", "/about"], ["How it works", "/how-it-works"], ["Data categories we review", "/what-data-we-buy"]],
      },
      {
        eyebrow: "Research method",
        title: "How this directory was built.",
        methodology: true,
        bg: "paper",
      },
    ],
    faqs: [
      { q: "Who buys company data?", a: "Direct data acquirers, AI developers, licensing platforms, marketplaces, referral services and data service vendors all buy or license data in different ways. Which is relevant depends on your data type, your rights and how you want it used." },
      { q: "Where can I sell my company's data?", a: "Start with buyers that consider your data category, accept companies from your country and assess rights before price. Muffin Data is one option: describe your dataset at a high level and we will review whether there may be a fit." },
      { q: "Which data buyers pay the most?", a: "There is no reliable public ranking. Most terms are negotiated privately and depend on data quality, uniqueness, rights, permitted uses and demand." },
      { q: "Are there data buying companies in Canada?", a: "A few Canadian companies operate in AI data — for example, Versos is building a video training-data marketplace. Most routes for Canadian data owners are US or international programmes that accept Canadian companies; check eligibility first." },
      { q: "Are data brokers the same as data buyers?", a: "No. Many data brokers mainly sell data, often about people. Some intermediaries connect data owners with buyers for a fee. Each directory entry is labelled so you can tell them apart." },
      { q: "Can companies from any country sell data to Muffin Data?", a: "Muffin Data welcomes enquiries from companies worldwide, subject to applicable law and commercial feasibility. Every opportunity is assessed individually, and the first step is a description — never raw files." },
      { q: "Can companies in the UK, Europe or Australia sell business data?", a: "Yes, where they own the data or are authorized to license it. Personal data brings in the UK GDPR, the EU GDPR or Australia's Privacy Principles, including their rules on sending data abroad. Non-personal operational data is usually simpler to assess." },
    ],
    related: [["Data buying companies in the USA", "/data-buying-companies-usa"], ["Data buying companies in India", "/data-buying-companies-india"], ["Top paying companies for data", "/top-paying-companies-for-data"]],
  },
  // ───────────────────────────── United States seller's guide ─────────────────────────────
  // Restored 4 Dec 2026 (it had 78 GSC impressions at ~16.6 before the 3 Dec merge).
  // Kept distinct from the hub: compact directory table only, US law and process detail here.
  {
    path: "/data-buying-companies-usa",
    updated: "2026-12-09",
    crumb: "Data buying companies in the USA",
    parent: ["Data buying companies", "/data-buying-companies"],
    metaTitle: "Data Buying Companies in the USA: A Seller's Guide | Muffin Data",
    metaDescription: "Find US data buyers, licensing platforms and marketplaces. See which seller enquiry routes are open and what to prepare before offering company data.",
    eyebrow: "United States · seller's guide",
    title: "Data Buying Companies in the USA:",
    titleAccent: "A Guide for US Businesses Selling Data.",
    intro: [
      "US businesses can approach a direct acquirer, work with a licensing platform or list a commercial data product on a marketplace. Each route has different entry requirements, and the sector, state and contractual rules that apply to your dataset still matter.",
      "This guide shows which routes have a public way to start, what kind of seller each serves, and what to check before sharing company data. The global directory has fuller profiles and coverage of other markets.",
    ],
    cta: ASSESS,
    sections: [
      {
        eyebrow: "US-serving routes",
        title: "Organizations a US data owner can research.",
        paras: ["Each organization below publicly serves US data owners or is based in the US. The label shows what it actually does — buy, license, list, refer or only sell data. Listing is not an endorsement, and none of these organizations has a relationship with Muffin Data."],
        directory: "usa",
        compact: true,
        bg: "paper",
      },
      {
        eyebrow: "Seller routes checked December 9, 2026",
        title: "Where a US data owner can start.",
        list: [
          "Direct acquisition. Mode publishes a qualification route for operational records and says its strongest fit is teams primarily based in the US with several years of records they own. Muffin Data also accepts descriptions for individual review through its seller form.",
          "Licensing through a platform. Protege invites data providers to become partners. Defined.ai has a Data Partner application for businesses offering existing datasets, with a separate application for collection and annotation suppliers.",
          "Marketplace listings. AWS Data Exchange requires AWS Marketplace seller registration and provider qualification. Snowflake Marketplace describes provider onboarding and publishing listings. A provider listing gives subscribers a way to discover or acquire access to a product.",
          "Direct model-developer enquiry. OpenAI’s public Data Partnerships page says it is not accepting submissions at present. Check the official programme page before relying on an older application link.",
        ],
        note: "The dated checks cover public entry routes. An enquiry, provider application or listing does not guarantee eligibility, a purchase or payment. Start with a high-level dataset description.",
        links: [["Dataset readiness checklist", "/insights/how-to-sell-your-company-data"], ["Submit a dataset description to Muffin Data", "/sell-your-data"]],
      },
      {
        eyebrow: "Federal checkpoints",
        title: "Federal rules that can decide what a US company may sell.",
        cards: [
          { t: "Health information (HIPAA)", d: "Covered entities and their business associates may not sell protected health information without patient authorization, with narrow exceptions. De-identification under HIPAA's standards is usually a precondition." },
          { t: "Financial data (GLBA)", d: "Financial institutions face limits on sharing nonpublic personal information with non-affiliated third parties, including notice and opt-out duties." },
          { t: "Student records (FERPA)", d: "Education records from schools that receive federal funding cannot generally be disclosed without consent. Edtech vendors are often bound by their school contracts too." },
          { t: "Children's data (COPPA)", d: "Data collected online from children under 13 carries parental-consent requirements that usually rule out onward sale." },
          { t: "Bulk sensitive data rule (28 CFR Part 202)", d: "Since 8 April 2025, a Justice Department rule restricts transactions that give countries of concern — China (including Hong Kong and Macau), Cuba, Iran, North Korea, Russia and Venezuela — or covered persons access to bulk US sensitive personal data or government-related data. Further due-diligence and audit duties applied from 6 October 2025." },
          { t: "Unfair or deceptive practices (FTC Act)", d: "Selling or repurposing data in a way that contradicts what your privacy notice told customers can be treated as deceptive. Check your published notices before any sale." },
        ],
        note: "Examples of what may need review — not legal advice or a complete list. Confirm your position with a US lawyer before any sale.",
        links: [["US data protection considerations", "/us-data-protection"]],
      },
      {
        eyebrow: "State checkpoints",
        title: "State privacy and data broker laws.",
        paras: [
          "A growing number of states have comprehensive consumer privacy laws. California's CCPA, as amended by the CPRA, is the broadest: since January 2023 it also covers personal information about employees and business contacts, and it gives consumers the right to opt out of the sale or sharing of their personal information. Most other state laws follow a similar pattern, with thresholds based on revenue or the number of consumers whose data a business processes.",
          "Several states — including California, Texas, Oregon and Vermont — require data brokers to register. These laws generally target businesses that sell personal information about consumers with whom they have no direct relationship. A company selling its own operational data is not automatically a data broker, but repeated sales of personal data can change that, so ask counsel.",
          "The simplest US datasets to assess are company-owned, non-personal or properly de-identified records — for example, aggregated transaction volumes, inventory and logistics events, de-identified support tickets or manufacturing sensor logs.",
        ],
        bg: "paper",
      },
      {
        eyebrow: "Contracts",
        title: "Your own agreements may restrict a sale.",
        list: [
          "Customer contracts and terms of service that limit how customer data may be used",
          "Vendor and SaaS agreements that restrict exporting or reselling platform data",
          "Confidentiality clauses with partners, suppliers or clients",
          "Licences for data you received from third parties — you usually cannot resell it",
          "Employee and contractor agreements, if records relate to staff",
          "Prior exclusivity or licensing deals covering the same dataset",
        ],
        cols: 2,
      },
      {
        eyebrow: "How a US sale works",
        title: "From description to signed agreement.",
        list: [
          "Describe the dataset at a high level: type, time span, volume and how it was collected",
          "Confirm ownership and any contractual or regulatory restrictions",
          "Agree de-identification and the fields that will be removed",
          "Review a sample under a confidentiality agreement, if the buyer needs one",
          "Negotiate scope, price, permitted uses, recipients and any exclusivity in writing",
          "Transfer the agreed dataset securely and receive payment on the agreed terms",
        ],
        bg: "paper",
      },
      {
        eyebrow: "US sectors",
        title: "Where US business data is often considered.",
        paras: ["Buyers tend to look for records that show how work actually gets done: orders and returns, production and quality logs, support conversations, software usage and operational workflows. Our industry pages explain what each sector can typically provide and what to remove first."],
        links: [["Retail & e-commerce data", "/industries/retail-ecommerce"], ["Manufacturing data", "/industries/manufacturing"], ["Technology & software data", "/industries/technology-software"], ["Customer support data", "/industries/customer-support"]],
      },
      {
        eyebrow: "Muffin Data and US companies",
        title: "Where Muffin Data fits for US sellers.",
        paras: [
          "Muffin Data is a direct data acquirer and considers datasets from US companies, subject to applicable law. Where a dataset qualifies, it buys or licenses it under a signed written agreement, and may supply it under written agreements to AI developers and other qualified buyers. Muffin Data does not have a US office; enquiries are handled centrally.",
          "Muffin Data will not accept transfers that would breach the Justice Department's bulk data rule, sector laws or your own contracts. An enquiry is not a promise to buy, and no price is guaranteed.",
        ],
        links: [["How it works", "/how-it-works"], ["Data categories we review", "/what-data-we-buy"]],
      },
    ],
    faqs: [
      { q: "What are the top data buying companies in the USA?", a: "There is no reliable ranking, because most deals are negotiated privately. The US routes we could verify include supplier programmes such as Mode, licensing platforms such as Protege and Defined.ai, and marketplaces such as AWS Data Exchange and Snowflake Marketplace. Each is listed in the table above with its source." },
      { q: "Is it legal to sell company data in the United States?", a: "Often, yes — if you own the data or are authorized to license it, and no sector law, state privacy law, federal transfer restriction or contract prevents it. Personal, health, financial, student and children's data carry the most restrictions. Take legal advice before any sale." },
      { q: "Can a small US business sell its data?", a: "Yes, but eligibility varies. Some programmes set minimum headcounts or years of records; others assess each dataset. A small business with several years of well-organized, company-owned records may still be of interest." },
      { q: "Do I become a data broker if I sell my company's data?", a: "Not automatically. State data broker laws generally target businesses that sell personal information about consumers they have no direct relationship with. If you sell personal data, ask counsel whether registration applies in the states where you operate." },
      { q: "Is Muffin Data a US company?", a: "Muffin Data does not have a US office. It considers datasets from US companies centrally, subject to US law, and every transaction is set out in a written agreement." },
      { q: "How do I sell company data in the United States safely?", a: "Start with a high-level description rather than files, confirm ownership and restrictions, de-identify personal information, and agree scope, permitted uses, recipients and payment in writing before any transfer." },
    ],
    related: [["Data buying companies (global directory)", "/data-buying-companies"], ["US data protection considerations", "/us-data-protection"], ["Top paying companies for data", "/top-paying-companies-for-data"]],
  },
  // ───────────────────────────── Regional buyer directory (India) ─────────────────────────────
  {
    path: "/data-buying-companies-india",
    crumb: "Data buying companies in India",
    parent: ["Data buying companies", "/data-buying-companies"],
    metaTitle: "Data Buying Companies in India: Buyers to Research | Muffin Data",
    metaDescription: "Which companies buy data from Indian businesses? A sourced shortlist of data buyers, marketplaces and AI data platforms, plus India's legal checks.",
    eyebrow: "India · data buyers",
    title: "Data Buying Companies in India:",
    titleAccent: "Buyers, Marketplaces and Platforms to Research.",
    intro: [
      "If you searched for data buying companies in India, or companies that pay for data in India, you will find very few organizations that publicly invite Indian businesses to sell datasets. Most AI data activity in India is data services — collection, annotation and evaluation — rather than buying existing company data.",
      "This page lists the routes we could verify, explains how each one works and sets out the legal questions an Indian company should answer before selling or licensing data.",
    ],
    cta: ASSESS,
    sections: [
      {
        eyebrow: "Sourced shortlist",
        title: "Data buyers, marketplaces and platforms relevant to Indian companies.",
        paras: ["Entries are classified by what they publicly do. Global marketplaces are included because they accept providers internationally; check each one's current eligibility for India-based sellers."],
        directory: "india",
      },
      {
        eyebrow: "Eligibility gaps",
        title: "Many advertised \"we buy your data\" programmes do not cover India.",
        paras: [
          "Several supplier-facing programmes publicly focus on other markets. For example, Mode states its strongest fit is teams primarily based in the US, and DataMine lists eligibility as the US, Canada and other Western English-speaking countries. Read eligibility criteria before sharing any information.",
          "Muffin Data accepts enquiries from companies in India and worldwide, subject to applicable law. An enquiry is not a promise to buy.",
        ],
        bg: "paper",
      },
      {
        eyebrow: "Indian legal checkpoints",
        title: "What to check before selling data from India.",
        list: [
          "The Digital Personal Data Protection Act, 2023 and its Rules — personal data needs a lawful basis, and data fiduciaries have notice and purpose obligations",
          "Restrictions the Government may place on transferring personal data to specified countries",
          "Sector rules — for example, Reserve Bank of India requirements on storing payment system data in India",
          "Copyright in documents, code and content your company did not create",
          "Client, vendor and employee contracts that limit how records may be used",
        ],
        note: "Examples of what may need review — not legal advice or a complete list.",
      },
      {
        eyebrow: "Indian-language and specialist data",
        title: "Where Indian datasets stand out.",
        paras: [
          "Data in Indian languages, India-specific operational records and domain data from sectors such as manufacturing, logistics, financial services workflows and agriculture are under-represented in public training data. Public initiatives such as the IndiaAI Datasets Platform collect non-personal datasets for public-good use; commercial buyers, by contrast, negotiate licences or purchases privately.",
        ],
        links: [["Industries we evaluate", "/industries"], ["Data categories we review", "/what-data-we-buy"]],
        bg: "paper",
      },
      {
        eyebrow: "Research method",
        title: "How this shortlist was built.",
        methodology: true,
      },
    ],
    faqs: [
      { q: "Which companies buy data in India?", a: "Few organizations publicly invite Indian companies to sell existing datasets. Global data marketplaces such as Datarade, AWS Data Exchange and Defined.ai accept providers internationally; OpenAI's data partnership programme is not currently accepting submissions; and Muffin Data evaluates enquiries from Indian companies. Many Indian AI data companies provide data services rather than buying data." },
      { q: "Can an Indian company sell its data to a foreign AI company?", a: "Possibly, if it has the rights to the data and the transfer complies with Indian law — including the Digital Personal Data Protection Act for any personal data, sector rules and contractual restrictions. Non-personal, company-owned operational data is usually the simplest starting point." },
      { q: "Who are the top paying companies for data in India?", a: "There is no reliable public ranking. Most terms are negotiated privately. See our page on top paying companies for data for what is actually public." },
    ],
    related: [["Data buying companies (global directory)", "/data-buying-companies"], ["Data buying companies in the USA", "/data-buying-companies-usa"], ["Top paying companies for data", "/top-paying-companies-for-data"]],
  },
  {
    path: "/top-paying-companies-for-data",
    crumb: "Top paying companies for data",
    parent: ["Data buying companies", "/data-buying-companies"],
    metaTitle: "Top Paying Companies for Data: What Is Public | Muffin Data",
    metaDescription: "Which companies pay for data, and how much? What is actually public: self-published figures, reported deals and negotiated terms, with sources.",
    eyebrow: "Guide · payments for data",
    title: "Top Paying Companies for Data:",
    titleAccent: "What Is Actually Public.",
    intro: [
      "People search for the highest paying data buyers expecting a league table. The honest answer is that comparable payment data does not exist: most data deals are negotiated privately, and the figures that are public are either companies' own marketing statements or media reports of individual deals.",
      "This page collects what is public, labels where each figure comes from, and explains what actually drives the price of a dataset.",
    ],
    cta: ASSESS,
    sections: [
      {
        eyebrow: "Public payment information",
        title: "Every published figure we could verify, with its source.",
        paras: ["Self-published figures are illustrative and not independently verified. Reported deal values concern specific large licences and do not indicate what other companies would be paid."],
        payments: true,
        note: "For every other organization in our directories: commercial terms are negotiated directly and are not publicly disclosed.",
      },
      {
        eyebrow: "Why there is no ranking",
        title: "Payments aren't comparable across buyers.",
        list: [
          "Figures cover different data types — video minutes, book titles, platform APIs, company records",
          "Some are per employee, some per dataset, some per year, some one-off",
          "Some are paid to the data owner; others are split with intermediaries or creators",
          "Many depend on exclusivity, permitted uses and how much preparation the data needs",
        ],
        bg: "paper",
      },
      {
        eyebrow: "What drives price",
        title: "What a buyer is likely to pay depends on…",
        list: ["Rights and provenance", "Uniqueness and scarcity", "Quality, completeness and structure", "Volume and historical depth", "Permitted uses and exclusivity", "Preparation and delivery effort", "Current buyer demand"],
        cols: 2,
        links: [["Our purchase policy", "/data-acquisition-policy"]],
      },
      {
        eyebrow: "Who pays for data",
        title: "Companies that pay for data, by type.",
        paras: ["Direct acquirers, AI developers, licensing platforms and cloud marketplaces all pay for data in different ways. Our directories classify each one and show how it works."],
        links: [["Data buying companies directory", "/data-buying-companies"], ["United States", "/data-buying-companies-usa"], ["India", "/data-buying-companies-india"]],
        bg: "paper",
      },
      {
        eyebrow: "Research method",
        title: "How this page was built.",
        methodology: true,
      },
    ],
    faqs: [
      { q: "Which company pays the most for data?", a: "No reliable, comparable evidence shows that any single buyer pays the most. Published figures are either self-reported marketing statements or reported values of specific deals." },
      { q: "How do I sell data to AI companies?", a: "Confirm you own or control the rights, remove or exclude personal and confidential information, describe the dataset at a high level, and approach buyers whose eligibility fits. Agree scope, permitted uses and payment in writing before transferring anything." },
      { q: "How much does Muffin Data pay for data?", a: "Muffin Data does not publish fixed prices or payout estimates. Each dataset is assessed individually, and any price is set out in a written proposal. An enquiry does not guarantee an offer." },
    ],
    related: [["Sell data to AI companies", "/sell-data-to-ai-companies"], ["Monetize business data", "/monetize-business-data"], ["Data buying companies guide", "/data-buying-companies"]],
  },
];

export const guideByPath = (path) => GUIDES.find((g) => g.path === path);
