/**
 * Option lists shared by the forms (browser) and the API (Worker validation).
 * Industry names must match `name` in src/content/industries.js (checked by tests).
 */
export const INDUSTRY_OPTIONS = [
  "Manufacturing & industrial",
  "Finance, accounting & insurance",
  "Healthcare & medical",
  "Retail & e-commerce",
  "Technology & software",
  "Logistics, transport & supply chain",
  "Education & research",
  "Real estate & construction",
  "Hospitality, travel & tourism",
  "Energy, utilities & environment",
  "Agriculture & food production",
  "Automotive & mobility",
  "Telecommunications & media",
  "Legal & professional services",
  "Human resources & recruitment",
  "Customer support & business operations",
  "Aerospace & aviation",
  "Mining & chemicals",
  "Pharmaceuticals & biotechnology",
  "Sports, entertainment & gaming",
  "Fashion, beauty & consumer goods",
  "Cybersecurity",
  "Advertising & marketing",
  "Non-profit & social enterprise",
  "Public infrastructure, water & waste",
  "Maritime & shipping",
  "Veterinary & animal care",
  "Other",
];

/** Data categories (see /what-data-we-buy). */
export const DATA_CATEGORIES = [
  "Operational data",
  "Industrial data",
  "Financial & accounting data",
  "Retail & commerce data",
  "Customer-support workflows",
  "Business process data",
  "Enterprise software data",
  "Research datasets",
  "Text & document datasets",
  "Speech & audio",
  "Image & video",
  "Multilingual data",
  "Specialist data",
  "AI workflow & evaluation data",
];

export const DATA_FORMATS = [
  "Spreadsheets (CSV / XLSX)",
  "Database / SQL exports",
  "JSON, XML or logs",
  "Documents (PDF / DOCX / TXT)",
  "Email or message archives",
  "Images",
  "Video",
  "Audio",
  "Sensor / time-series",
  "Other",
];

export const EMPLOYEE_BANDS = ["1–10", "11–50", "51–200", "201–1,000", "1,001–5,000", "More than 5,000"];
export const YEARS_IN_OPERATION = ["Less than 2 years", "2–5 years", "6–10 years", "11–20 years", "More than 20 years"];
export const UPDATE_FREQUENCY = ["One-off / historical only", "Daily", "Weekly", "Monthly", "Quarterly or less often", "Continuous / real-time"];

export const YES_NO_UNSURE = ["Yes", "No", "Not sure"];
export const OWNERSHIP = ["Yes — fully owned by us", "Partly — some third-party content", "No — we hold a licence or permission", "Not sure"];
export const AUTHORITY = ["Yes", "No", "Not sure — needs review"];
export const PRIOR_LICENSING = ["No, never", "Yes — currently licensed to others", "Yes — in the past, now ended", "Not sure"];
export const EXCLUSIVITY_INTEREST = ["Yes, interested", "Open to discussing", "No — prefer non-exclusive"];
export const COMMERCIAL_ARRANGEMENTS = ["Outright purchase (ownership transfer)", "Exclusive licence", "Non-exclusive licence", "Open to proposals"];

export const RIGHTS_CONFIRMATION = [
  "We own the data or hold authority to sell or license it",
  "Partly — some content belongs to third parties",
  "Not sure — we need help assessing this",
];
export const EXISTING_LICENSING = ["None", "Yes — existing licences or contracts apply", "Not sure"];
export const CONTACT_METHODS = ["Email", "Phone", "Video call"];

export const PARTNER_CATEGORIES = [
  "Data collection provider",
  "Data annotation / labelling provider",
  "Data processing or preparation firm",
  "Research institution",
  "Industry association / network",
  "Consultancy or adviser",
  "Other",
];
export const MODALITIES = ["Text", "Documents", "Tabular / structured", "Speech & audio", "Image", "Video", "Sensor / time-series", "Code", "Multilingual"];

export const AI_TIMELINES = ["Within 1 month", "1–3 months", "3–6 months", "6+ months / exploratory"];
export const AI_LICENSING_MODELS = ["Exclusive", "Non-exclusive", "Custom collection", "Not decided"];

export const CONTACT_TOPICS = [
  "Selling my company's data",
  "Data evaluation question",
  "Data partnership",
  "AI developer / dataset requirement",
  "Privacy or data request",
  "Media or something else",
];
