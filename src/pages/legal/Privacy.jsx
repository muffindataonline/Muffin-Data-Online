import { Link } from "react-router-dom";
import { LegalLayout } from "./LegalLayout";
import { SITE } from "@/config/site";

export default function Privacy() {
  const mail = <a href={SITE.mailto}>{SITE.email}</a>;
  return (
    <LegalLayout title="Privacy Policy" intro={`This Privacy Policy explains how ${SITE.name} ("we", "us", "our") collects, uses, shares and protects personal information when you visit ${SITE.domain}, submit a form or contact us. We welcome enquiries from companies worldwide and aim to handle personal information in line with the data protection laws that apply to it, including India's Digital Personal Data Protection Act, 2023 and, where applicable, the EU and UK GDPR. We do not claim any certification of compliance.`}>
      <h2>1. Scope</h2>
      <p>This policy covers personal information we receive through this website: the Sell Your Data, Data Evaluation, Data Partner, AI Developer and Contact forms, and email correspondence. It does not cover datasets acquired under a purchase agreement; any personal data within an acquired dataset is governed by that agreement and its Data Processing and Security Schedule.</p>

      <h2>2. Information we collect</h2>
      <h3>Information you give us</h3>
      <ul>
        <li>Contact details: name, designation, business email address and phone number.</li>
        <li>Organisation details: company name, website, country and region, industry, business domain, size and years in operation.</li>
        <li>Descriptions of data assets: data types, volume, date range, formats, how data was generated, and your answers about ownership, authority, personal information, restrictions, prior licensing and exclusivity.</li>
        <li>Partner and developer details: capabilities, requirements and related information you provide.</li>
        <li>Anything else you include in a message.</li>
      </ul>
      <h3>Information collected automatically</h3>
      <ul>
        <li>Technical data such as IP address (stored only as a one-way hash for rate-limiting), browser user agent and request logs, processed by our hosting provider for security, abuse prevention and reliability.</li>
      </ul>
      <p><strong>Please do not submit raw datasets, client files or other people's personal data through this website.</strong> Our forms are for descriptions only. Any transfer of data happens only under a signed agreement using an approved secure process.</p>

      <h2>3. Why we use your information</h2>
      <ul>
        <li>To evaluate your data submission, evaluation request, application or enquiry, and to respond to you.</li>
        <li>To manage any resulting discussions, NDA, proposal or agreement.</li>
        <li>To send emails you have requested, including confirmation of your submission.</li>
        <li>To keep this website secure, prevent spam and abuse, and comply with legal obligations.</li>
      </ul>
      <p>We rely on your consent given when submitting a form, on steps taken at your request before entering into a contract, on our legitimate interests in running and securing our business, and on legal obligations, as applicable. We do not sell your personal information or use it for unrelated marketing without separate consent.</p>

      <h2>4. Who we share it with</h2>
      <p>We share personal information only with service providers that help us run this website and respond to you, under confidentiality and security obligations — currently Cloudflare (hosting, database and security) and our transactional email provider. These providers may process data outside your country, including outside India, the EEA and the UK. Where required, we rely on lawful transfer mechanisms. We may also disclose information where required by law or to protect our legal rights. We do not share your submission with prospective buyers of data without your agreement.</p>

      <h2>5. Retention</h2>
      <p>We keep submissions and correspondence for as long as needed to evaluate and respond, and generally no longer than 24 months after our last meaningful contact, unless a longer period is required by law or by a signed agreement. You can ask us to delete your information sooner.</p>

      <h2>6. Security</h2>
      <p>We use reasonable safeguards appropriate to the information, including HTTPS encryption in transit, access-controlled storage, limited access and logging. No method of transmission or storage is completely secure. We will notify you and the relevant authorities of a personal data breach where the law requires.</p>

      <h2>7. Your rights</h2>
      <p>Depending on where you are, you may have the right to access, correct, update or delete your personal information; to withdraw consent; to object to or restrict certain processing; to data portability; to nominate a person to exercise your rights; and to complain to a data protection authority (for example the Data Protection Board of India, an EU supervisory authority or the UK ICO). To exercise a right, email {mail} or use the <Link to="/contact#form" state={{ prefill: { topic: "privacy" } }}>contact form</Link>.</p>

      <h2>8. Grievance redressal</h2>
      <p>If you have a concern about how we handle your personal information, contact our Grievance Officer at {mail} with the subject line "Grievance". We will acknowledge your complaint promptly and aim to resolve it within 30 days.</p>

      <h2>9. Cookies</h2>
      <p>We do not use advertising cookies. With your consent only, we use Google Analytics 4 to measure, in aggregate, how the website is used; Google processes this usage data (such as pages viewed, approximate location and device type) on our behalf, and we never send it form contents or contact details. Analytics stays off unless you accept it, and you can withdraw consent at any time from "Cookie settings" in the footer. See our <Link to="/cookie-policy">Cookie Policy</Link>.</p>

      <h2>10. Children</h2>
      <p>This website is intended for businesses and professionals. We do not knowingly collect personal information from anyone under 18.</p>

      <h2>11. Changes</h2>
      <p>We may update this policy. The "last updated" date above shows when it last changed.</p>

      <h2>12. Contact</h2>
      <p>{SITE.legalEntity} · {mail} · <Link to="/">{SITE.domain}</Link></p>
    </LegalLayout>
  );
}
