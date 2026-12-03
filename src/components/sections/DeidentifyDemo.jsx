import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/** Fictional before/after example showing how identifiers are transformed. */
const before = [
  ["From", "Priya Raman <priya.raman@example.in>"],
  ["To", "Arjun Mehta <arjun@example.com>"],
  ["Body", "Hi Arjun, attaching the revised lease for 14 Lodhi Road. Please call me on +91 98100 12345 before Friday. PAN for the filing: ABCPR1234F."],
];
const after = [
  ["From", "[PERSON_1] <[EMAIL_1]>"],
  ["To", "[PERSON_2] <[EMAIL_2]>"],
  ["Body", "Hi [PERSON_2], attaching the revised lease for [ADDRESS_1]. Please call me on [PHONE_1] before Friday. [GOVT_ID — removed]."],
];

export function DeidentifyDemo() {
  const [clean, setClean] = useState(true);
  const rows = clean ? after : before;
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Illustrative example · fictional data</p>
        <button type="button" onClick={() => setClean((c) => !c)} aria-pressed={clean} className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:border-gold">
          {clean ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {clean ? "De-identified" : "Original"}
        </button>
      </div>
      <dl className="divide-y divide-line font-mono text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[64px_1fr] gap-3 px-5 py-3.5">
            <dt className="text-muted">{k}</dt>
            <dd className="leading-relaxed text-ink">
              {v.split(/(\[[A-Z_0-9 —a-z]+\])/g).map((part, i) =>
                part.startsWith("[") ? <mark key={i} className="rounded bg-champagne/60 px-1 text-ink">{part}</mark> : <span key={i}>{part}</span>,
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
