import { Link } from "react-router-dom";
import { LegalLayout } from "./LegalLayout";
import { SITE } from "@/config/site";

export default function DataSubmissionTerms() {
  return (
    <LegalLayout title="Data Submission Terms" intro={`These terms apply when you submit information about a data asset to ${SITE.name} through this website or by email, including through the Sell Your Data and Data Evaluation forms. By submitting, you accept them on behalf of your organisation.`}>
      <h2>1. An enquiry is not a sale</h2>
      <p>Submitting an enquiry does not itself constitute a sale, purchase commitment, transfer of ownership, grant of licence or exclusivity agreement. A purchase is confirmed only through a written agreement signed by the authorised parties.</p>

      <h2>2. No guarantee of acceptance, price or payment</h2>
      <p>Every submission is reviewed individually. Submissions are not automatically accepted, and {SITE.name} has no obligation to make a proposal. No price, valuation or payment is guaranteed or implied before terms are agreed in a signed agreement. Payment terms are defined by the individual purchase contract.</p>

      <h2>3. Exclusivity</h2>
      <p>No exclusivity applies to anything you submit. Exclusivity — including any 24-month exclusivity period — applies only to a specific, clearly identified dataset under a signed purchase agreement, and starts only on the commencement date stated in that agreement. See <Link to="/exclusivity-agreement">24-month exclusivity</Link>.</p>

      <h2>4. What to submit — and what not to</h2>
      <ul>
        <li>Submit descriptions, schemas, data dictionaries and non-sensitive sample descriptions approved by your organisation for initial review.</li>
        <li>Do not submit raw datasets, personal data, confidential client information, credentials or any information you are not authorised to share.</li>
        <li>Detailed samples are exchanged only after a mutual NDA, through an approved secure process.</li>
      </ul>

      <h2>5. Your confirmations</h2>
      <p>By submitting, you confirm that you are authorised to submit the information on behalf of your organisation, that it is accurate to the best of your knowledge, and that you will disclose relevant restrictions — including personal or sensitive information, third-party rights, existing licences and contractual restrictions — as the evaluation progresses. Your answers are not binding warranties; any warranties are given only in a signed agreement.</p>

      <h2>6. How we use your submission</h2>
      <p>We use your submission only to evaluate the opportunity, communicate with you and manage any resulting discussions, and we treat it as commercially confidential. We will not share it with prospective buyers or third parties (other than our service providers) without your agreement. Personal information is handled under our <Link to="/privacy-policy">Privacy Policy</Link>.</p>

      <h2>7. Your rights remain yours</h2>
      <p>Submitting information transfers no rights in your data to {SITE.name}. If we do not proceed, or you decide not to, you remain free to use, sell or license your data as you wish.</p>

      <h2>8. Rights and eligibility</h2>
      <p>We consider only eligible data assets. The seller must have appropriate rights and authority. Personal data requires applicable legal review, sensitive information requires additional safeguards, and third-party contractual restrictions must be disclosed. Owning a device, account, database or premises does not automatically grant rights over every record stored there. See our <Link to="/data-acquisition-policy">Data Acquisition Policy</Link>.</p>

      <h2>9. Contact</h2>
      <p>Questions about these terms: <a href={SITE.mailto}>{SITE.email}</a>.</p>
    </LegalLayout>
  );
}
