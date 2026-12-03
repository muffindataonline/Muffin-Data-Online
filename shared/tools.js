/**
 * Business tools grouped into "work areas". Used by the tools section on
 * /what-data-we-buy. Third-party names describe common business software only
 * and imply no partnership or endorsement.
 */
export const WORK_AREAS = [
  { id: "communication", label: "Communication", tools: [["slack", "Slack"], ["teams", "Microsoft Teams"], ["gmail", "Gmail"], ["outlook", "Outlook"]] },
  { id: "tracking", label: "Work tracking", tools: [["jira", "Jira"], ["asana", "Asana"], ["trello", "Trello"], ["zoho-projects", "Zoho Projects"]] },
  { id: "documents", label: "Documents", tools: [["google-drive", "Google Drive"], ["sharepoint", "SharePoint / OneDrive"], ["notion", "Notion"], ["confluence", "Confluence"]] },
  { id: "customers", label: "Customers", tools: [["salesforce", "Salesforce"], ["hubspot", "HubSpot"], ["zoho-crm", "Zoho CRM"], ["freshdesk", "Freshdesk"], ["zendesk", "Zendesk"]] },
  { id: "finance", label: "Finance & operations", tools: [["tally", "Tally"], ["zoho-books", "Zoho Books"], ["quickbooks", "QuickBooks"]] },
  { id: "code", label: "Code", tools: [["github", "GitHub"], ["gitlab", "GitLab"]] },
];

export const TOOL_IDS = WORK_AREAS.flatMap((a) => a.tools.map(([id]) => id));
export const TOOL_NAME = Object.fromEntries(WORK_AREAS.flatMap((a) => a.tools.map(([id, name]) => [id, name])));

export const NEVER_ACQUIRED = [
  "HR & payroll records",
  "Health information",
  "Passwords & credentials",
  "Customer personal data",
  "Government IDs & card numbers",
  "Children's data",
];

/** How well the selected tools link up into one picture of the work. */
export function linkage(areasCovered) {
  if (areasCovered === 0) return { level: 0, label: "—", note: "Pick the tools your team has used to see a profile." };
  if (areasCovered === 1) return { level: 1, label: "Single source", note: "Useful, but one tool only shows one side of the work." };
  if (areasCovered === 2) return { level: 2, label: "Moderate", note: "Two kinds of record start to show how work moves between people." };
  if (areasCovered <= 4) return { level: 3, label: "Strong", note: "Conversations, tasks and documents connect — the kind of data AI developers look for." };
  return { level: 4, label: "Exceptional", note: "Work can be followed end to end across tools. Rare and highly sought after." };
}

/**
 * Optional official logo files. Download each vendor's logo from its official
 * brand/press page (check its brand guidelines), save it in /public/tools/ and
 * add the path here, e.g.  slack: "/tools/slack.svg".
 * Tools without a logo file show a neutral monogram tile instead.
 */
export const TOOL_LOGOS = {};
