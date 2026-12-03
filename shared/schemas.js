/**
 * Form schemas shared by the React front end and the Cloudflare Worker API,
 * so validation rules can never drift apart.
 */
import { z } from "zod";
import { COUNTRIES } from "./countries";
import {
  INDUSTRY_OPTIONS, DATA_CATEGORIES, DATA_FORMATS, EMPLOYEE_BANDS, YEARS_IN_OPERATION, UPDATE_FREQUENCY,
  YES_NO_UNSURE, OWNERSHIP, AUTHORITY, PRIOR_LICENSING, EXCLUSIVITY_INTEREST, COMMERCIAL_ARRANGEMENTS,
  RIGHTS_CONFIRMATION, EXISTING_LICENSING, CONTACT_METHODS, PARTNER_CATEGORIES, MODALITIES,
  AI_TIMELINES, AI_LICENSING_MODELS, CONTACT_TOPICS,
} from "./options";

const req = (max, msg = "This field is required") => z.string({ error: msg }).trim().min(1, msg).max(max, `Please keep this under ${max} characters`);
const opt = (max) => z.string().trim().max(max, `Please keep this under ${max} characters`).optional().or(z.literal(""));
const choice = (list, msg = "Please choose an option") => z.enum(list, { error: () => msg });
const many = (list, msg) => z.array(z.enum(list), { error: () => msg }).min(1, msg).max(list.length);
const manyOpt = (list) => z.array(z.enum(list)).max(list.length).default([]);

const email = z.string({ error: "Please enter a valid email" }).trim().toLowerCase().email("Please enter a valid email").max(200);
/** Business email: rejects common free webmail domains. */
const FREE_MAIL = /@(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|aol|icloud|me|mail|gmx|proton|protonmail|yandex|rediffmail|zoho)\.[a-z.]+$/i;
const businessEmail = email.refine((v) => !FREE_MAIL.test(v), "Please use your official business email address");
const phone = z
  .string({ error: "Please enter a phone number with country code" })
  .trim()
  .regex(/^\+[0-9][0-9\s\-()]{6,22}$/, "Include the country code, e.g. +44 20 7946 0000");
const website = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === "" || /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/i.test(v), "Please enter a valid website")
  .optional();
const country = choice(COUNTRIES, "Please choose a country");
const consent = z.literal(true, { error: () => "Please confirm to continue" });
const honeypot = z.string().max(500).optional();

/** FORM A — Sell your data (/sell-your-data). Split into steps for the UI. */
export const sellStep1 = z.object({
  fullName: req(120, "Please enter your full name").pipe(z.string().min(2, "Please enter your full name")),
  designation: req(120, "Please enter your designation"),
  email: businessEmail,
  phone,
  company: req(160, "Please enter your company name"),
  website,
  country,
  stateRegion: opt(120),
  industry: choice(INDUSTRY_OPTIONS, "Please choose an industry"),
  businessDomain: opt(160),
  employees: choice(EMPLOYEE_BANDS, "Please choose a range"),
  yearsInOperation: choice(YEARS_IN_OPERATION, "Please choose a range"),
});
export const sellStep2 = z.object({
  dataTypes: many(DATA_CATEGORIES, "Choose at least one type of data"),
  description: req(4000, "Please describe the data").pipe(z.string().min(40, "Please add a little more detail (at least 40 characters)")),
  volume: req(200, "Please give an approximate volume"),
  dateRange: req(120, "Please give the date range covered"),
  formats: many(DATA_FORMATS, "Choose at least one format"),
  updateFrequency: choice(UPDATE_FREQUENCY),
  generationMethod: req(2000, "Please explain how the data was generated or collected"),
});
export const sellStep3 = z.object({
  ownsData: choice(OWNERSHIP),
  authorityToSell: choice(AUTHORITY),
  personalInfo: choice(YES_NO_UNSURE),
  confidentialThirdParty: choice(YES_NO_UNSURE),
  previouslyLicensed: choice(PRIOR_LICENSING),
  contractualRestrictions: choice(YES_NO_UNSURE),
  availableExclusively: choice(YES_NO_UNSURE),
  exclusivityInterest: choice(EXCLUSIVITY_INTEREST),
  commercialArrangement: choice(COMMERCIAL_ARRANGEMENTS),
  documentationLinks: opt(1000),
  comments: opt(3000),
  consent,
  submissionTerms: consent,
  companyFax: honeypot,
});
export const sellSchema = sellStep1.merge(sellStep2).merge(sellStep3);

/** FORM B — Get a data evaluation (/get-a-data-evaluation). */
export const evaluationSchema = z.object({
  fullName: req(120, "Please enter your name"),
  company: req(160, "Please enter your company name"),
  email: businessEmail,
  website,
  country,
  industry: choice(INDUSTRY_OPTIONS, "Please choose an industry"),
  dataCategory: choice(DATA_CATEGORIES, "Please choose a data category"),
  volume: req(200, "Please give an approximate volume"),
  period: req(120, "Please give the period covered"),
  format: choice(DATA_FORMATS, "Please choose the main format"),
  description: req(4000, "Please describe the data").pipe(z.string().min(30, "Please add a little more detail (at least 30 characters)")),
  rightsConfirmation: choice(RIGHTS_CONFIRMATION),
  existingLicensing: choice(EXISTING_LICENSING),
  preferredContact: choice(CONTACT_METHODS),
  phone: z.union([z.literal(""), phone]).optional(),
  consent,
  companyFax: honeypot,
});

/** FORM C — Data partner application (/data-partners). */
export const partnerSchema = z.object({
  organisation: req(160, "Please enter your organisation"),
  contactPerson: req(120, "Please enter a contact name"),
  email,
  country,
  website,
  partnerCategory: choice(PARTNER_CATEGORIES),
  sourcingCapability: req(2000, "Please describe your sourcing capability"),
  collectionCapacity: opt(400),
  modalities: many(MODALITIES, "Choose at least one modality"),
  languages: opt(400),
  qualityAssurance: opt(2000),
  consentRightsProcesses: req(2000, "Please describe how you manage consent and rights"),
  securityMeasures: opt(2000),
  experience: opt(2000),
  additional: opt(2000),
  consent,
  companyFax: honeypot,
});

/** FORM D — AI developer enquiry (/ai-developers). */
export const aiDeveloperSchema = z.object({
  fullName: req(120, "Please enter your name"),
  email: businessEmail,
  organisation: req(160, "Please enter your organisation"),
  role: opt(120),
  website,
  country,
  modalities: many(MODALITIES, "Choose at least one modality"),
  domains: manyOpt(INDUSTRY_OPTIONS),
  requirements: req(4000, "Please describe your dataset requirements").pipe(z.string().min(30, "Please add a little more detail (at least 30 characters)")),
  volume: opt(200),
  timeline: choice(AI_TIMELINES),
  licensingModel: choice(AI_LICENSING_MODELS),
  consent,
  companyFax: honeypot,
});

/** General contact (/contact). */
export const contactSchema = z.object({
  fullName: req(120, "Please enter your name"),
  email,
  phone: z.union([z.literal(""), phone]).optional(),
  organisation: opt(160),
  country: z.union([z.literal(""), country]).optional(),
  topic: choice(CONTACT_TOPICS, "Please choose a topic"),
  message: req(3000, "Please write a message").pipe(z.string().min(10, "Please write a little more (at least 10 characters)")),
  consent,
  companyFax: honeypot,
});

/** Registry used by the API: kind → schema, ID prefix, labels. */
export const FORMS = {
  sell: { schema: sellSchema, prefix: "MDS", label: "Sell your data submission" },
  evaluation: { schema: evaluationSchema, prefix: "MDE", label: "Data evaluation request" },
  partner: { schema: partnerSchema, prefix: "MDP", label: "Data partner application" },
  "ai-developer": { schema: aiDeveloperSchema, prefix: "MDA", label: "AI developer enquiry" },
  contact: { schema: contactSchema, prefix: "MDC", label: "Contact message" },
};
