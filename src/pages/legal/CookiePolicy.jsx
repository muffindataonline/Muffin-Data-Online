import { LegalLayout } from "./LegalLayout";
import { SITE } from "@/config/site";

export default function CookiePolicy() {
  return (
    <LegalLayout title="Cookie Policy" intro={`This policy explains how ${SITE.domain} uses cookies and similar technologies.`}>
      <h2>1. Strictly necessary technologies</h2>
      <p>Our hosting and security provider (Cloudflare) may use strictly necessary mechanisms to protect the Website against abuse and to keep it available. We also store your cookie choice in your browser's local storage so we don't ask again on every page. These do not track you across other websites and cannot be switched off.</p>
      <h2>2. Analytics cookies (only with your consent)</h2>
      <p>With your permission, we use Google Analytics 4 to understand, in aggregate, which pages are visited and whether our forms are started or submitted. Analytics is off by default: until you choose "Accept analytics", the Google Analytics script is not loaded, no request is sent to Google and no analytics cookies are set.</p>
      <p>If you accept, Google Analytics sets first-party cookies named <code>_ga</code> and <code>_ga_&lt;ID&gt;</code>, which normally last up to 2 years. We do not send form contents, names, email addresses or phone numbers to Google, and Google signals, advertising features and ad personalisation are switched off.</p>
      <h2>3. No advertising cookies</h2>
      <p>We do not use advertising, social media or other third-party tracking cookies.</p>
      <h2>4. Changing your choice</h2>
      <p>You can change or withdraw your consent at any time using "Cookie settings" in the footer of every page. If you withdraw consent, analytics stops immediately and we delete the Google Analytics cookies from your browser.</p>
      <h2>5. Fonts and assets</h2>
      <p>Fonts and images are served from our own domain.</p>
      <h2>6. Contact</h2>
      <p><a href={SITE.mailto}>{SITE.email}</a></p>
    </LegalLayout>
  );
}
