import { Link } from "react-router-dom";
import { LegalLayout } from "./LegalLayout";
import { SITE } from "@/config/site";

export default function Terms() {
  return (
    <LegalLayout title="Terms of Use" intro={`These Terms of Use govern your use of ${SITE.domain} (the "Website"), operated by ${SITE.legalEntity}. By using the Website you agree to these terms.`}>
      <h2>1. About the Website</h2>
      <p>The Website provides information about {SITE.name}'s business data acquisition activities and forms through which organisations can describe data assets, request evaluations, apply to partner or share dataset requirements. Nothing on the Website is an offer to purchase or license any data, a valuation, or a binding commitment of any kind.</p>

      <h2>2. No offer, no commitment</h2>
      <p>Submitting a form does not create a sale, purchase commitment, transfer of ownership, licence or exclusivity agreement. Any purchase is confirmed only by a written agreement signed by authorised representatives of both parties. Submissions are also governed by our <Link to="/data-submission-terms">Data Submission Terms</Link>.</p>

      <h2>3. Who may use the Website</h2>
      <p>The Website is intended for businesses, organisations and professionals. If you submit information on behalf of an organisation, you confirm that you are authorised to do so.</p>

      <h2>4. Acceptable use</h2>
      <ul>
        <li>You must provide accurate information and must not submit anything unlawful, misleading, or containing malware.</li>
        <li>You must not upload raw datasets, personal data of others, or information that is confidential to a third party.</li>
        <li>You must not attempt to disrupt, probe or gain unauthorised access to the Website or its API, or submit automated or bulk requests.</li>
      </ul>

      <h2>5. Content and intellectual property</h2>
      <p>The Website's text, design, graphics and logo are owned by or licensed to {SITE.name}. You may view and share pages for your own business purposes but may not copy or republish substantial parts without permission. Third-party names, where mentioned, are used descriptively and imply no partnership or endorsement.</p>

      <h2>6. Information only</h2>
      <p>Content on the Website — including Insights articles and industry pages — is general information, not legal, financial, tax or regulatory advice. You should take independent advice before selling, licensing or transferring any data.</p>

      <h2>7. Liability</h2>
      <p>To the extent permitted by law, the Website is provided "as is" and {SITE.name} is not liable for any indirect or consequential loss arising from its use. Nothing in these terms limits liability that cannot be limited by law.</p>

      <h2>8. Governing law</h2>
      <p>These terms are governed by the laws of {SITE.jurisdiction}, and the courts there have jurisdiction, unless mandatory local law provides otherwise. Purchase agreements set out their own governing law.</p>

      <h2>9. Changes and contact</h2>
      <p>We may update these terms; the date above shows the latest version. Questions: <a href={SITE.mailto}>{SITE.email}</a>.</p>
    </LegalLayout>
  );
}
