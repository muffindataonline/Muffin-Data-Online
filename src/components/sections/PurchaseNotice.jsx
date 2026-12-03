import { Info } from "lucide-react";
import { Link } from "react-router-dom";

/** The standing "an enquiry is not a sale" notice (§7, §18). */
export function PurchaseNotice({ className = "", dark = false }) {
  return (
    <aside className={`flex gap-4 rounded-md border p-5 text-sm leading-relaxed ${dark ? "border-white/15 bg-white/[0.04] text-white/70" : "border-champagne bg-champagne-soft text-ink/80"} ${className}`}>
      <Info aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
      <p>
        <strong className={dark ? "text-white" : "text-ink"}>Important:</strong> submitting an enquiry does not itself constitute a sale, purchase commitment, transfer of ownership, grant of licence or exclusivity agreement. A purchase is confirmed only through a written agreement signed by the authorised parties. See our <Link to="/data-submission-terms" className={dark ? "text-gold underline" : "link"}>Data Submission Terms</Link>.
      </p>
    </aside>
  );
}
