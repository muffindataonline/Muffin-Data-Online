import * as opts from "../shared/options.js";
import { COUNTRIES } from "../shared/countries.js";

export const base = {
  fullName: "Synthetic Tester", email: "tester@example.test", company: "Fixture Co",
  organisation: "Fixture Co", phone: "+12025550123", country: COUNTRIES[0], consent: true,
  description: "Synthetic records only, used to exercise the form validation and storage path.",
  industry: opts.INDUSTRY_OPTIONS[0], volume: "100 synthetic rows",
};
export const fixtures = {
  sell: {
    designation: "Test lead", employees: opts.EMPLOYEE_BANDS[0], yearsInOperation: opts.YEARS_IN_OPERATION[0],
    dataTypes: [opts.DATA_CATEGORIES[0]], dateRange: "2025", formats: [opts.DATA_FORMATS[0]],
    updateFrequency: opts.UPDATE_FREQUENCY[0], generationMethod: "Synthetic fixture generator",
    ownsData: opts.OWNERSHIP[0], authorityToSell: opts.AUTHORITY[0], personalInfo: opts.YES_NO_UNSURE[0],
    confidentialThirdParty: opts.YES_NO_UNSURE[0], previouslyLicensed: opts.PRIOR_LICENSING[0],
    contractualRestrictions: opts.YES_NO_UNSURE[0], availableExclusively: opts.YES_NO_UNSURE[0],
    exclusivityInterest: opts.EXCLUSIVITY_INTEREST[0], commercialArrangement: opts.COMMERCIAL_ARRANGEMENTS[0],
    submissionTerms: true,
  },
  evaluation: {
    dataCategory: opts.DATA_CATEGORIES[0], period: "2025", format: opts.DATA_FORMATS[0],
    rightsConfirmation: opts.RIGHTS_CONFIRMATION[0], existingLicensing: opts.EXISTING_LICENSING[0],
    preferredContact: opts.CONTACT_METHODS[0],
  },
  partner: {
    contactPerson: "Synthetic Tester", partnerCategory: opts.PARTNER_CATEGORIES[0],
    sourcingCapability: "Generated synthetic fixtures", modalities: [opts.MODALITIES[0]],
    consentRightsProcesses: "No personal or confidential data",
  },
  "ai-developer": {
    modalities: [opts.MODALITIES[0]], requirements: "Synthetic example, without any real dataset requirements.",
    timeline: opts.AI_TIMELINES[0], licensingModel: opts.AI_LICENSING_MODELS[0],
  },
  contact: { topic: opts.CONTACT_TOPICS[0], message: "Isolated synthetic contact submission." },
};
