import { Mail, FileText, MessagesSquare, PhoneCall, BarChart3, Receipt, LifeBuoy, PenTool, Ban, Sparkles } from "lucide-react";
import { ToolsPicker } from "@/components/sections/ToolsPicker";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { FinalCta } from "@/components/sections/FinalCta";

const types = [
  { id: "email", icon: Mail, title: "Email & calendars", why: "Email is where professional judgement is written down: how a request is understood, how advice is phrased, how a disagreement is resolved. Calendars add the rhythm of the work around it.", sources: "Microsoft 365, Outlook, Gmail, Google Workspace, Zoho Mail", excluded: "Personal mailboxes, HR and medical correspondence, legally privileged threads you flag" },
  { id: "documents", icon: FileText, title: "Documents & business files", why: "Contracts, reports, proposals, memos and their successive drafts show how expert work takes shape — and how it improves through revision.", sources: "SharePoint, OneDrive, Google Drive, Dropbox, network drives", excluded: "Identity documents, scanned IDs, payslips, files you mark confidential" },
  { id: "chat", icon: MessagesSquare, title: "Internal chat & collaboration", why: "Team threads capture the quick decisions, hand-offs and problem-solving that never make it into a formal document.", sources: "Slack, Microsoft Teams, Google Chat, Jira, Confluence, Notion", excluded: "Direct messages unless explicitly agreed, social or off-topic channels" },
  { id: "calls", icon: PhoneCall, title: "Calls & meeting transcripts", why: "Transcripts reflect how professionals actually speak with clients and colleagues — explanations, clarifying questions and negotiation.", sources: "Zoom, Google Meet, Teams recordings, call-centre platforms", excluded: "Raw audio and video (we work with text), recordings without a lawful basis" },
  { id: "crm", icon: BarChart3, title: "CRM & sales records", why: "Notes, stages and outcomes show how relationships develop and why deals are won or lost — rich material for business-reasoning models.", sources: "Salesforce, HubSpot, Zoho CRM, Pipedrive", excluded: "Payment details, personal contact data (transformed or removed)" },
  { id: "billing", icon: Receipt, title: "Billing & operational records", why: "Time entries, invoices, job sheets and workflow logs tie activity to measurable results, which helps models learn what good outcomes look like.", sources: "Tally, QuickBooks, Zoho Books, practice-management and ERP systems", excluded: "Bank account and card numbers, tax IDs, salary data" },
  { id: "support", icon: LifeBuoy, title: "Support tickets & service records", why: "A ticket captures a problem, the back-and-forth to diagnose it and a resolution — a near-perfect training example for helpful AI assistants.", sources: "Zendesk, Freshdesk, Jira Service Management, Help Scout", excluded: "Attachments with personal data, identity verification steps" },
  { id: "design", icon: PenTool, title: "Design & engineering files", why: "Drawings, models and their revision histories help AI tools understand technical work in architecture, engineering and product design.", sources: "AutoCAD, Revit, Figma, SolidWorks exports", excluded: "Client-confidential projects you exclude, files under third-party licence" },
];

const signals = [
  { t: "Several connected systems", d: "Email, documents and CRM describing the same work are worth far more together than apart." },
  { t: "Years of consistent history", d: "Three or more years of records kept in the same tools is a strong starting point." },
  { t: "Outcomes, not just activity", d: "Closed matters, resolved tickets, paid invoices — records that show how things ended." },
  { t: "Clear ownership", d: "Data your organisation created in the course of its own business, with no conflicting obligations." },
];

const declined = [
  "Data your organisation doesn't own or isn't allowed to sell",
  "Records created mainly about children",
  "Biometric data, government ID numbers and payment card numbers",
];

export default function DataWeLicense() {
  return (
    <>
      <PageHero
        crumb="Data we license"
        eyebrow="Data we license"
        title={<>The everyday records that teach AI <span className="text-gold-deep">how real work gets done.</span></>}
        intro="Not every file is valuable, and not every valuable file is suitable. Here's what AI developers look for, where it usually lives, and what we always leave out."
      />

      <section className="bg-champagne-soft py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="eyebrow mb-4">Is it a fit?</p>
            <h2 className="text-[2rem] leading-tight sm:text-[2.6rem]">You're likely a fit if…</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-ink/70">None of these is a hard rule — but the more that apply, the stronger your dataset is likely to be.</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              ["Three or more years of history", "Records kept in the same tools for several years."],
              ["A team that works on computers", "Typically 6+ desk staff in legal, 10+ in CA, finance or healthcare, 30+ elsewhere."],
              ["Connected tools", "Email, documents and a CRM, ticketing or accounting system that describe the same work."],
              ["You own the records", "Created by your organisation in the course of its own business."],
              ["Clear authority", "Someone who can approve licensing — partners, directors, a liquidator or an acquirer."],
              ["Data still exists", "Workspaces haven't been deleted. If you're closing, talk to us first."],
            ].map(([t, d]) => (
              <li key={t} className="rounded-[6px] border border-line bg-paper p-5"><p className="font-semibold">{t}</p><p className="mt-1 text-sm text-muted">{d}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y border-line bg-paper py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Data categories" title="Eight kinds of operational data we assess." />
          <div className="mt-14 grid gap-5 lg:grid-cols-2">
            {types.map((t, i) => (
              <Reveal key={t.id} delay={(i % 2) * 0.06}>
                <article id={t.id} className="h-full scroll-mt-28 rounded-lg border border-line bg-canvas/50 p-7 sm:p-8">
                  <div className="flex items-center gap-4">
                    <span className="grid h-12 w-12 place-items-center rounded-xl bg-paper text-gold-deep ring-1 ring-line"><t.icon className="h-5 w-5" aria-hidden /></span>
                    <h3 className="text-2xl">{t.title}</h3>
                  </div>
                  <p className="mt-5 text-[15px] leading-7 text-ink/80">{t.why}</p>
                  <dl className="mt-5 grid gap-3 border-t border-line pt-5 text-sm">
                    <div className="grid grid-cols-[110px_1fr] gap-3"><dt className="font-semibold text-ink">Typical sources</dt><dd className="text-muted">{t.sources}</dd></div>
                    <div className="grid grid-cols-[110px_1fr] gap-3"><dt className="font-semibold text-ink">Usually excluded</dt><dd className="text-muted">{t.excluded}</dd></div>
                  </dl>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="mt-8 text-xs text-muted">Product names are trademarks of their respective owners and are listed only to describe common data sources. Muffin Data is not affiliated with or endorsed by these companies.</p>
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Quality signals" title="What makes a dataset stand out." />
            <ul className="mt-10 space-y-5">
              {signals.map((s, i) => (
                <Reveal key={s.t} delay={i * 0.05}>
                  <li className="flex gap-4">
                    <Sparkles className="mt-1 h-5 w-5 shrink-0 text-gold" aria-hidden />
                    <div><h3 className="font-sans text-base font-semibold tracking-normal">{s.t}</h3><p className="mt-1 text-[15px] text-muted">{s.d}</p></div>
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>
          <Reveal delay={0.1}>
            <div className="h-full rounded-lg bg-ink p-8 text-white sm:p-10">
              <Ban className="h-7 w-7 text-champagne" aria-hidden />
              <h2 className="mt-5 text-3xl !text-white">A few simple limits</h2>
              <p className="mt-3 text-[15px] text-white/65">Almost everything else is welcome. We just can't buy:</p>
              <ul className="mt-6 space-y-3">
                {declined.map((d) => <li key={d} className="flex gap-3 text-[15px] text-white/85"><span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{d}</li>)}
              </ul>
              <Button to="/trust" variant="ghost" className="mt-8 !border-white/20 !bg-transparent !text-white hover:!bg-white/10" arrow>How we protect data</Button>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-night py-20 text-white sm:py-24">
        <div className="container-x">
          <p className="eyebrow mb-4">Linked work is worth more</p>
          <h2 className="max-w-3xl text-[2rem] leading-tight !text-white sm:text-[2.6rem]">One tool shows a slice of the work. Several show the whole story.</h2>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-white/65">A request arrives by email, becomes a task, gets discussed in chat, produces a document and ends in an invoice. When records from each step can be linked, AI developers can see how work actually flows — and that's what makes a dataset valuable.</p>
          <div className="mt-10 rounded-[8px] bg-champagne-soft p-6 text-ink sm:p-9"><ToolsPicker /></div>
        </div>
      </section>

      <FinalCta title="Not sure which of your systems would qualify?" cta="Ask for an assessment" to="/get-a-quote" />
    </>
  );
}
