/**
 * Data buyer & marketplace research register (plain data, no JSX).
 * Drives the directory sections on the regional "data buying companies" pages
 * and /top-paying-companies-for-data.
 *
 * Rules: every entry is sourced; nothing here implies a relationship with
 * Muffin Data; payment information is reported only where a public source
 * states it, attributed, and never presented as a ranking or a guarantee.
 */

export const VERIFIED_ON = "2026-11-25";
export const VERIFIED_LABEL = "25 November 2026";

/** Transparent classification labels. */
export const LABELS = {
  programme: { n: 1, t: "Verified public acquisition programme", d: "The company publicly invites organizations to supply, sell or license data to it, on its own website." },
  marketplace: { n: 2, t: "Verified marketplace or supplier programme", d: "A platform with a documented route for data owners to list or license data to third-party buyers." },
  potential: { n: 3, t: "Potential buyer — direct confirmation required", d: "Publicly reported to license data, but no open programme for companies to apply was found." },
  broker: { n: 4, t: "Data broker / intermediary", d: "Connects data owners with buyers, refers sellers, or advises on monetization; may be paid a fee or commission." },
  vendor: { n: 5, t: "Data vendor — not confirmed as a buyer", d: "Sells data or data services. Included for context; no route to buy datasets from companies was verified." },
};

const NEGOTIATED = "Commercial terms are negotiated directly and are not publicly disclosed.";

export const BUYERS = [
  {
    id: "openai", name: "OpenAI — Data Partnerships", url: "https://openai.com/index/data-partnerships", country: "United States",
    category: "AI model developer", label: "potential", verified: "4 December 2026",
    data: "Large-scale text, image, audio and video datasets not easily accessible online; public (open-source) and private dataset tracks.",
    programme: "Data Partnerships was announced in November 2023 for public and private training datasets, excluding sensitive or personal information and third-party data. As checked on 4 December 2026, the page carries an editor's note that the programme is not accepting submissions at the moment.",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["OpenAI — Data Partnerships", "https://openai.com/index/data-partnerships"], ["TechCrunch, 9 Nov 2023", "https://techcrunch.com/2023/11/09/openai-wants-to-work-with-organizations-to-build-new-ai-training-data-sets"]],
    regions: ["usa", "north-america", "worldwide", "india", "canada"],
    note: "Not currently accepting submissions, according to OpenAI's own page (checked 4 December 2026). Listed because OpenAI licenses data through negotiated deals.",
  },
  {
    id: "mode", name: "Mode (data.mode.inc)", url: "https://data.mode.inc/", country: "Not stated on site (focus on US-based teams)",
    category: "Direct buyer of operational business data", label: "programme",
    data: "Copies of operational records — email, documents, chat, call transcripts, CRM and billing — de-identified before supply for AI research and training.",
    programme: "Public supplier landing page with eligibility criteria (minimum headcounts by sector) and an online estimate tool. States the strongest fit is several years of owned records and teams primarily based in the US.",
    payment: "Publishes an indicative payout range on its website (stated as $100K–$5M) and says estimates are illustrative, not offers; final terms follow a full review and a written agreement.",
    disclosure: "self-published",
    sources: [["Mode — data.mode.inc", "https://data.mode.inc/"]],
    regions: ["usa", "north-america", "canada", "worldwide"],
    note: "Figures are the company's own marketing statements and were not independently verified.",
  },
  {
    id: "protege", name: "Protege", url: "https://www.withprotege.ai/", country: "United States (New York)",
    category: "AI training-data platform", label: "marketplace",
    data: "Licensed real-world datasets — healthcare, media and video, audio, motion capture and other verticals.",
    programme: "Two-sided platform: data holders license datasets through structured agreements and AI builders purchase licensed access.",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["Protege (company site)", "https://www.withprotege.ai/"], ["SiliconANGLE, 8 Jan 2026", "https://siliconangle.com/2026/01/08/protege-raises-30m-grow-governed-marketplace-ai-training-data/"], ["AlleyWatch interview, Jan 2026", "https://alleywatch.com/2026/01/protege-ai-training-data-licensing-real-world-data-bobby-samuels/"]],
    regions: ["usa", "north-america", "worldwide"],
  },
  {
    id: "defined", name: "Defined.ai", url: "https://defined.ai/partnerships", country: "United States (Seattle)",
    category: "AI data marketplace", label: "marketplace",
    data: "Speech, text, image, video and multimodal datasets for AI training, testing and fine-tuning.",
    programme: "Partnership programmes for businesses that own or process data to sell datasets through the Defined.ai marketplace; lists active data opportunities.",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["Defined.ai — Partnerships", "https://defined.ai/partnerships"], ["Defined.ai — Data supplier programme", "https://defined.ai/partnerships/ai-service-supplier"]],
    regions: ["usa", "north-america", "worldwide", "india", "canada"],
    note: "Defined.ai publishes a scam alert about unauthorized use of its name — contact it only through its official domain.",
  },
  {
    id: "troveo", name: "Troveo", url: "https://troveo.ai/", country: "United States (Austin)",
    category: "Video licensing platform", label: "marketplace",
    data: "Video footage — including unpublished creator and studio footage — licensed to AI companies for model training.",
    programme: "Content owners submit footage and Troveo arranges licences with AI developers, earning a commission on deals.",
    payment: "Media reports (January 2025) quoted Troveo's CEO saying it had paid over $5 million to creators. Per-deal terms are not published.",
    disclosure: "reported",
    sources: [["The Decoder (citing Bloomberg), Jan 2025", "https://the-decoder.com/openai-and-google-are-buying-youtubers-unpublished-videos-for-up-to-4-per-minute/"], ["Semafor, Oct 2025", "https://www.semafor.com/article/10/30/2025/the-ai-boom-is-turning-old-content-into-cash-cows-for-creators"]],
    regions: ["usa", "north-america", "worldwide"],
    note: "Relevant to video owners only — not a buyer of general business records.",
  },
  {
    id: "datarade", name: "Datarade", url: "https://providers.datarade.ai/apply", country: "Germany (Berlin)",
    category: "Data marketplace", label: "marketplace",
    data: "Commercial data products across hundreds of categories, including AI training datasets.",
    programme: "Data providers apply to publish products and receive buyer enquiries through the Datarade Provider Studio; applications are reviewed by Datarade.",
    payment: "Prices are set by each provider; Datarade does not publish what sellers earn.", disclosure: "provider-set",
    sources: [["Datarade — Apply as a data provider", "https://providers.datarade.ai/apply"]],
    regions: ["worldwide", "india", "canada", "usa", "north-america"],
  },
  {
    id: "aws", name: "AWS Data Exchange", url: "https://docs.aws.amazon.com/data-exchange/latest/userguide/provider-getting-started.html", country: "United States",
    category: "Cloud data marketplace", label: "marketplace",
    data: "Third-party data products delivered to AWS customers by subscription.",
    programme: "Organizations register as AWS Marketplace sellers and must be qualified by the AWS Data Exchange team before publishing data products.",
    payment: "Providers set their own offer prices; there is no standard payout.", disclosure: "provider-set",
    sources: [["AWS — Getting started as a provider", "https://docs.aws.amazon.com/data-exchange/latest/userguide/provider-getting-started.html"]],
    regions: ["usa", "north-america", "worldwide", "india", "canada"],
  },
  {
    id: "snowflake", name: "Snowflake Marketplace", url: "https://docs.snowflake.com/en/collaboration/provider-becoming", country: "United States",
    category: "Cloud data marketplace", label: "marketplace",
    data: "Datasets, data services and apps shared with Snowflake customers, including paid listings.",
    programme: "Organizations accept provider terms, create a provider profile and publish free or paid listings.",
    payment: "Providers set prices for paid listings; no standard payout.", disclosure: "provider-set",
    sources: [["Snowflake — Use listings as a provider", "https://docs.snowflake.com/en/collaboration/provider-becoming"]],
    regions: ["usa", "north-america", "worldwide"],
  },
  {
    id: "versos", name: "Versos", url: "https://betakit.com/versos-wants-to-turn-video-libraries-into-fuel-for-ai-training/", country: "Canada (Saint John, New Brunswick)",
    category: "Video training-data marketplace", label: "marketplace",
    data: "Rights-cleared video libraries from studios and creators, structured into datasets for AI developers.",
    programme: "Building a Video Training Data Marketplace that matches studio and creator libraries with AI buyers and licensors.",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["BetaKit", "https://betakit.com/versos-wants-to-turn-video-libraries-into-fuel-for-ai-training/"], ["The Logic", "https://thelogic.co/briefing/versos-raises-1-85m-seed-to-sell-video-data-to-ai-firms/"]],
    regions: ["canada", "north-america"],
    note: "Early-stage company; relevant to video owners only.",
  },
  {
    id: "datamine", name: "DataMine (data-mine.co)", url: "https://data-mine.co/", country: "Not stated (eligibility: US, Canada and other Western English-speaking countries)",
    category: "Referral intermediary", label: "broker",
    data: "Operational data (email, CRM, chat, tickets, documents) and creative data (CAD, design, audio) for AI labs.",
    programme: "Estimate and introduction service; its site discloses that it may receive a referral fee or commission. Eligibility: 20+ employees and 3+ years in business.",
    payment: "Publishes per-employee estimate figures on its website and states that estimates are illustrative and offers are not guaranteed.",
    disclosure: "self-published",
    sources: [["DataMine — data-mine.co", "https://data-mine.co/"]],
    regions: ["usa", "canada", "north-america"],
    note: "Not a buyer itself, by its own description. Figures are marketing statements and were not independently verified.",
  },
  {
    id: "opentrain", name: "OpenTrain AI", url: "https://www.opentrain.ai/company-data-licensing/canada/", country: "Not stated",
    category: "Matching / referral service", label: "broker",
    data: "Company work records licensed directly to AI data buyers.",
    programme: "Sellers complete a short form and are matched to AI data buyers; the licence is signed between the seller and the buyer. States it never receives or holds licensed data; buyers may pay it a referral reward.",
    payment: "Does not promise an amount; any offer is set by the buyer.", disclosure: "negotiated",
    sources: [["OpenTrain AI — Data licensing in Canada", "https://www.opentrain.ai/company-data-licensing/canada/"]],
    regions: ["canada", "usa", "north-america"],
  },
  {
    id: "eaglealpha", name: "Eagle Alpha", url: "https://www.eaglealpha.com/", country: "Ireland / United States",
    category: "Alternative-data intermediary", label: "broker",
    data: "Alternative datasets used by asset managers and investment firms.",
    programme: "Connects alternative-data vendors with institutional buyers and advises companies on data monetization.",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["Business Wire, 2019 — vendor initiatives", "https://businesswire.com/news/home/20190308005251/en/Eagle-Alpha-Announces-New-Initiatives-Vendors-Alternative"], ["FactSet partnership release", "https://investor.factset.com/news-releases/news-release-details/factset-teams-eagle-alpha-provide-alternative-data-solutions"]],
    regions: ["worldwide"],
    note: "Relevant mainly to data with value for investment research.",
  },
  {
    id: "firstparty", name: "Gulp Data (now part of FirstParty)", url: "https://www.businesswire.com/news/home/20260804035078/en/", country: "United States",
    category: "Data valuation & monetization services", label: "broker",
    data: "Proprietary company data prepared as data products for licensing.",
    programme: "Data valuation and monetization services; FirstParty, an enterprise data commercialization company, announced its acquisition of Gulp Data in August 2026.",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["Business Wire, 4 Aug 2026", "https://www.businesswire.com/news/home/20260804035078/en/"]],
    regions: ["usa", "north-america"],
  },
  {
    id: "aikosh", name: "AIKosh — IndiaAI Datasets Platform", url: "https://aikosh.indiaai.gov.in/", country: "India",
    category: "Government dataset platform", label: "marketplace",
    data: "Non-personal and anonymized India-relevant datasets, models and AI artefacts.",
    programme: "Expression of Interest invites institutions — industry, start-ups, academia and civil society — to register and contribute datasets. Individual contributors are not eligible under the EOI.",
    payment: "A contribution platform; no payment programme for contributors was found.", disclosure: "none",
    sources: [["IndiaAI — EOI to contribute datasets", "https://indiaai.gov.in/article/now-open-expression-of-interest-eoi-to-contribute-datasets-to-aikosh"], ["AIKosh FAQs", "https://aikosh.indiaai.gov.in/home/faqs/"]],
    regions: ["india"],
    note: "Useful for visibility and public-good datasets, not for selling data.",
  },
  {
    id: "google", name: "Google", url: "https://www.engadget.com/reddit-is-licensing-its-content-to-google-to-help-train-its-ai-models-200013007.html", country: "United States",
    category: "AI model developer", label: "potential",
    data: "Publicly reported licensing of large content platforms (for example, Reddit's data API).",
    programme: "No open programme for companies to apply to sell data was found.",
    payment: "Reported, not confirmed by the parties: the Reddit agreement was reported (February 2024) as worth about $60 million a year.",
    disclosure: "reported",
    sources: [["Engadget, Feb 2024", "https://www.engadget.com/reddit-is-licensing-its-content-to-google-to-help-train-its-ai-models-200013007.html"]],
    regions: ["usa", "worldwide"],
  },
  {
    id: "microsoft", name: "Microsoft", url: "https://www.bloomberg.com/news/articles/2024-11-19/microsoft-signs-ai-learning-deal-with-news-corp-s-harpercollins", country: "United States",
    category: "AI model developer", label: "potential",
    data: "Reported licence for select HarperCollins nonfiction titles for AI training; has also sourced Indian-language speech data through Karya.",
    programme: "No open programme for companies to apply to sell data was found.",
    payment: "Reported per-title figures were published in late-2024 coverage of the HarperCollins arrangement; Microsoft declined to comment.",
    disclosure: "reported",
    sources: [["Bloomberg, 19 Nov 2024", "https://www.bloomberg.com/news/articles/2024-11-19/microsoft-signs-ai-learning-deal-with-news-corp-s-harpercollins"], ["eWeek, Dec 2024", "https://www.eweek.com/news/harpercollins-books-train-microsoft-ai-models/"]],
    regions: ["usa", "worldwide"],
  },
  {
    id: "amazon", name: "Amazon", url: "https://techcrunch.com/2025/05/29/the-new-york-times-and-amazon-ink-ai-licensing-deal", country: "United States",
    category: "AI model developer", label: "potential",
    data: "Multi-year licence for New York Times editorial content, including use in training Amazon's foundation models.",
    programme: "No open programme for companies to sell training data directly was found (AWS Data Exchange is listed separately as a marketplace).",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["TechCrunch, 29 May 2025", "https://techcrunch.com/2025/05/29/the-new-york-times-and-amazon-ink-ai-licensing-deal"]],
    regions: ["usa", "worldwide"],
  },
  {
    id: "anthropic", name: "Anthropic", url: "https://www.adweek.com/media/anthropic-licensing-deal-ap-election/", country: "United States",
    category: "AI model developer", label: "potential",
    data: "Reported content and data licensing deal with the Associated Press (November 2026); says it uses data obtained through specific partnerships.",
    programme: "No open programme for companies to apply to sell data was found.",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["Adweek, Nov 2026", "https://www.adweek.com/media/anthropic-licensing-deal-ap-election/"]],
    regions: ["usa", "worldwide"],
  },
  {
    id: "karya", name: "Karya", url: "https://www.marketplace.org/episode/2023/08/24/how-one-company-hopes-to-alleviate-poverty-in-india-with-ethical-data", country: "India (Bengaluru)",
    category: "Ethical data company (nonprofit)", label: "vendor",
    data: "Indian-language speech, text and image data created by paid workers; clients have included Microsoft and Google.",
    programme: "Creates and sells data; workers receive royalties when data is resold. Not a buyer of company datasets.",
    payment: "Pays its own workers; no programme to buy company data.", disclosure: "none",
    sources: [["Marketplace (APM), Aug 2023", "https://www.marketplace.org/episode/2023/08/24/how-one-company-hopes-to-alleviate-poverty-in-india-with-ethical-data"], ["Microsoft Source Asia", "https://news.microsoft.com/source/asia/?p=1152"]],
    regions: ["india"],
  },
  {
    id: "telus", name: "TELUS Digital", url: "https://www.telusdigital.com/about/newsroom/telus-digital-expands-in-asia-and-argentina-to-meet-growing-demand-for-ai-and-cx-solutions", country: "Canada (Vancouver)",
    category: "AI data services", label: "vendor",
    data: "Data annotation, collection, validation and fine-tuning services, with delivery sites including Bengaluru.",
    programme: "Provides AI data services to model builders; no route for companies to sell datasets to it was verified.",
    payment: "Not applicable.", disclosure: "none",
    sources: [["TELUS Digital newsroom", "https://www.telusdigital.com/about/newsroom/telus-digital-expands-in-asia-and-argentina-to-meet-growing-demand-for-ai-and-cx-solutions"]],
    regions: ["canada", "north-america", "india"],
  },
  {
    id: "shaip", name: "Shaip", url: "https://www.shaip.com/solution/company-internal-knowledge-datasets/", country: "United States",
    category: "AI training-data provider", label: "potential",
    data: "Licensed datasets (speech, medical, text, image, video); also offers to help enterprises license approved internal business data for AI training.",
    programme: "Licenses datasets and offers enterprise data curation and licensing services; whether it buys company datasets outright was not confirmed.",
    payment: NEGOTIATED, disclosure: "negotiated",
    sources: [["Shaip — Company internal knowledge datasets", "https://www.shaip.com/solution/company-internal-knowledge-datasets/"], ["Shaip — Data catalogs & licensing", "https://www.shaip.com/offerings/data-catalogs-licensing/"]],
    regions: ["usa", "worldwide"],
  },
  {
    id: "toloka", name: "Toloka", url: "https://toloka.ai/about-us", country: "Netherlands (Amsterdam area)",
    category: "Human data for AI", label: "vendor",
    data: "Expert-created training and evaluation data; a crowdsourcing and expert network.",
    programme: "Supplies data services to AI developers; no route for companies to sell datasets to it was verified.",
    payment: "Not applicable.", disclosure: "none",
    sources: [["Toloka — About us", "https://toloka.ai/about-us"]],
    regions: ["worldwide"],
  },
];

export const buyersFor = (region) => BUYERS.filter((b) => b.regions.includes(region));
export const PAYMENT_PUBLIC = BUYERS.filter((b) => ["self-published", "reported"].includes(b.disclosure));

/** Candidates researched but not listed on any page, and why (shown in the methodology). */
export const RESEARCHED_NOT_LISTED = [
  ["Scale AI, Appen, Innodata, iMerit, Surge AI, Turing, Mercor, micro1, Handshake AI", "Data-labeling, annotation or expert-work providers. They pay people for work or sell data services; no route for companies to sell existing datasets to them was verified."],
  ["Meta, NVIDIA", "No public programme for companies to sell or license data to them was found during this review."],
  ["Google DeepMind", "Considered together with Google; no separate supplier programme was found."],
];
