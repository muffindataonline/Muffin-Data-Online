import { useState } from "react";
import { Plus } from "lucide-react";
import faqData from "@/content/faqs.json";

export const ALL_FAQS = faqData.flatMap((c) => c.items);
const HOME_ORDER = ["buy", "who-can-sell", "outside-india", "price", "guarantee", "exclusivity", "scope", "own"];
export const HOME_FAQS = HOME_ORDER.map((id) => ALL_FAQS.find((f) => f.id === id)).filter(Boolean);
export const FAQ_CATEGORIES = faqData;

/** Accessible accordion. Answers stay in the DOM (good for SEO). */
export function FaqList({ items = HOME_FAQS, defaultOpen = 0, dark = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={dark ? "divide-y divide-white/10 border-y border-white/10" : "divide-y divide-line rounded-lg border border-line bg-paper"}>
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={f.id} id={f.id} className="scroll-mt-28">
            <h3 className="font-sans text-base tracking-normal">
              <button type="button" aria-expanded={isOpen} aria-controls={`faq-${f.id}`} id={`faq-btn-${f.id}`} onClick={() => setOpen(isOpen ? null : i)} className={`flex w-full items-center justify-between gap-6 py-5 text-left text-[15.5px] font-medium transition ${dark ? "text-white hover:text-gold" : "px-6 text-ink hover:text-gold-deep sm:px-8"}`}>
                {f.q}
                <Plus aria-hidden className={`h-5 w-5 shrink-0 text-gold transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`} />
              </button>
            </h3>
            <div id={`faq-${f.id}`} role="region" aria-labelledby={`faq-btn-${f.id}`} className={`grid transition-all duration-300 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
              <div className="overflow-hidden">
                <p className={`pb-6 text-[15px] leading-7 ${dark ? "max-w-3xl text-white/65" : "px-6 text-muted sm:px-8"}`}>{f.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
