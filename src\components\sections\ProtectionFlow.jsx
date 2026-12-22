import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * "Your records stay yours" — animated six-stage flow.
 * A fictional sample record travels from the organisation (panel A),
 * through Muffin Data's processing (panel B), to AI developers (panel C).
 * Desktop/tablet: autoplays while in view, one step every 2 s, and stops on the
 * last step (no loop); steps are clickable; respects reduced motion.
 * Mobile (< 768 px): no animation — every panel shows its full details at once.
 */

const STEPS = [
  { title: "Original company records", body: "Your live systems stay exactly where they are, under your control." },
  { title: "Approved data copy", body: "Your company's data is copied in a one-time, read-only export." },
  { title: "Privacy review & de-identification", body: "Assess whether identifiers or sensitive material must be excluded and what safeguards the proposed use requires." },
  { title: "Rights & quality checks", body: "Ownership, permissions and data quality are verified and documented." },
  { title: "Purchased dataset", body: "A defined dataset is bought under a signed agreement — not your raw records." },
  { title: "AI research & development", body: "Supplied to AI developers under written agreements, to train and evaluate models." },
];
const STEP_MS = 2000;
const LAST = STEPS.length - 1;
const MOBILE_QUERY = "(max-width: 767px)";

// Fictional example record (no real people or companies).
const ORIGINAL = { client: "Kaveri Textiles Pvt Ltd", contact: "Rohan Iyer", phone: "+91 00000 00000", issue: "Duplicate GST invoice raised", resolution: "Credit note issued, client informed" };
const MASKED = { client: "ORG_014", contact: "PERSON_022" };

function Field({ label, value, changed, removed, dark }) {
  return (
    <div className={`transition-all duration-500 ${removed ? "max-h-0 opacity-0" : "max-h-20 opacity-100"}`}>
      <p className={`text-[11px] ${dark ? "text-white/60" : "text-white/60"}`}>{label}</p>
      <p className={`mt-0.5 text-[14px] transition-colors duration-500 ${changed ? "font-medium text-gold" : "text-white/90"}`}>{value}</p>
    </div>
  );
}

function Panel({ owner, title, active, children, dashed }) {
  return (
    <div className="flex min-w-0 flex-col">
      <p className="mono-label text-white/60">{owner}</p>
      <p className="mt-1 text-[15px] text-white">{title}</p>
      <div className={`relative mt-3 flex min-h-[288px] flex-1 flex-col rounded-[4px] border transition-colors duration-500 ${active ? "border-gold/80 bg-white/[0.06]" : dashed ? "border-dashed border-white/20" : "border-white/15 bg-white/[0.03]"}`}>
        {children}
      </div>
    </div>
  );
}

function Connector({ label, on }) {
  return (
    <div aria-hidden className="flex items-center justify-center lg:flex-col lg:pt-20">
      <span className={`font-mono text-[10.5px] uppercase tracking-[0.14em] transition-colors duration-500 ${on ? "text-gold" : "text-white/50"}`}>{label}</span>
      <span className={`ml-2 h-px w-10 transition-colors duration-500 lg:ml-0 lg:mt-2 ${on ? "bg-gold" : "bg-white/25"}`} />
    </div>
  );
}

function FlowPanels({ s }) {
  const inB = s >= 1 && s <= 4;
  const masked = s >= 2;
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
      {/* A — Your organisation */}
      <Panel owner="Your organisation" title="Original records" active={s === 0}>
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <span className="font-mono text-[12px] text-white/80">Support / Ticket 1187</span>
          <span className="font-mono text-[11px] text-white/60">2024</span>
        </div>
        <div className="space-y-3 px-4 py-4">
          <Field label="Client" value={ORIGINAL.client} />
          <Field label="Contact" value={ORIGINAL.contact} />
          <Field label="Phone" value={ORIGINAL.phone} />
          <Field label="Issue" value={ORIGINAL.issue} />
          <Field label="Resolution" value={ORIGINAL.resolution} />
        </div>
        <p className="mt-auto border-t border-white/10 px-4 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/60">Stays in your systems</p>
      </Panel>

      <Connector label="Copy" on={s >= 1} />

      {/* B — Muffin Data */}
      <Panel owner="Muffin Data" title={s <= 1 ? "Approved copy" : s === 2 ? "De-identification" : s === 3 ? "Rights & quality checks" : "Purchased dataset"} active={inB} dashed={s === 0}>
        {s === 0 ? (
          <div className="m-auto font-mono text-[12px] text-white/50">Awaiting approved scope</div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="font-mono text-[12px] text-white/80">Approved copy</span>
              <span className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.1em] transition-colors duration-500 ${s >= 4 ? "bg-gold text-ink" : s >= 2 ? "bg-gold/15 text-gold" : "bg-white/10 text-white/70"}`}>
                {s === 1 ? "Scope 2019–25" : s === 2 ? "De-identified" : s === 3 ? "Verified" : s === 4 ? "Purchased" : "Delivered"}
              </span>
            </div>
            <div className="space-y-3 px-4 py-4">
              <Field label="Client" value={masked ? MASKED.client : ORIGINAL.client} changed={masked} />
              <Field label="Contact" value={masked ? MASKED.contact : ORIGINAL.contact} changed={masked} />
              <Field label="Phone" value={ORIGINAL.phone} removed={masked} />
              <Field label="Issue" value={ORIGINAL.issue} />
              <Field label="Resolution" value={ORIGINAL.resolution} />
            </div>
            <div className="mt-auto border-t border-white/10 px-4 py-2.5">
              {s >= 3 ? (
                <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-gold">
                  {["Ownership", "Permissions", "Quality"].map((c) => <li key={c} className="flex items-center gap-1"><Check className="h-3 w-3" />{c}</li>)}
                </ul>
              ) : (
                <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/60">{s === 2 ? "Phone number removed · names replaced" : "Only approved systems & dates"}</p>
              )}
            </div>
            {s >= 4 && <p aria-hidden className="absolute bottom-14 right-3 rotate-[-6deg] rounded-[2px] border border-gold px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-gold max-md:static max-md:mx-4 max-md:mb-3 max-md:w-fit">Agreement MD-031</p>}
          </>
        )}
      </Panel>

      <Connector label="Deliver" on={s >= 5} />

      {/* C — AI developers */}
      <Panel owner="AI developers" title="AI research & development" active={s === 5} dashed={s < 5}>
        {s < 5 ? (
          <div className="m-auto font-mono text-[12px] text-white/50">Delivered under agreement</div>
        ) : (
          <div className="flex flex-1 flex-col bg-gold/[0.07] p-4">
            <span className="w-fit rounded-[2px] bg-gold px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink">Training example</span>
            <p className="mt-4 font-display text-[22px] leading-tight text-white">How the problem was solved.</p>
            <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
              <Field label="Issue" value={ORIGINAL.issue} />
              <Field label="Resolution" value={ORIGINAL.resolution} />
            </div>
            <p className="mt-auto pt-4 text-[11.5px] text-white/50">No names, no contact details — just the know-how.</p>
          </div>
        )}
      </Panel>
    </div>
  );
}

export function ProtectionFlow() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia?.(MOBILE_QUERY);
    if (!mq) return;
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Advance one step every STEP_MS; stop on the last step instead of looping.
  const running = playing && inView && !hovered && !isMobile && step < LAST;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setStep((s) => Math.min(s + 1, LAST)), STEP_MS);
    return () => window.clearTimeout(t);
  }, [running, step]);
  useEffect(() => { if (step === LAST) setPlaying(false); }, [step]);

  const onControl = () => {
    if (finished) { setStep(0); setPlaying(true); }
    else setPlaying((p) => !p);
  };

  const s = step;
  const finished = s === LAST;

  return (
    <section id="protection" aria-labelledby="protection-h" className="scroll-mt-24 bg-night py-20 text-white sm:py-28">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow mb-5 !text-gold">Data protection</p>
            <h2 id="protection-h" className="text-[2.5rem] leading-[1.02] !text-white sm:text-[3.6rem]">
              Explore an acquisition or licence.<br /><span className="!text-gold">Start with a dataset description.</span>
            </h2>
          </div>
          <div>
            <p className="text-[16px] leading-7 text-white/70">
              Keep original records in your systems during initial qualification. If an opportunity proceeds, agree what may be shared, the permitted uses and which safeguards apply.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button to="/sell-your-data" arrow>Sell your data</Button>
              <Button to="/trust-governance" variant="light">How we protect data</Button>
            </div>
          </div>
        </div>

        {/* Animated flow */}
        <div ref={ref} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} className="mt-14 rounded-[6px] border border-white/10 bg-night-2 p-5 sm:p-8">
          {/* Mobile: static, every panel fully detailed (final state), no animation */}
          <div className="md:hidden"><FlowPanels s={LAST} /></div>
          {/* Tablet & desktop: animated */}
          <div className="hidden md:block"><FlowPanels s={s} /></div>

          {/* Controls */}
          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/60">Illustrative example · fictional data</p>
            <button type="button" onClick={onControl} aria-pressed={finished ? undefined : !playing} className="hidden items-center gap-2 rounded-[3px] border border-white/20 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-white/80 hover:bg-white/10 md:inline-flex">
              {finished ? <RotateCcw className="h-3.5 w-3.5" /> : playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} {finished ? "Replay" : playing ? "Pause" : "Play"}
            </button>
          </div>
        </div>

        {/* Six steps */}
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6" aria-label="Six stages of data protection">
          {STEPS.map((st, i) => {
            const active = i === s;
            return (
              <li key={st.title} className="relative">
                <button type="button" onClick={() => { setStep(i); setPlaying(false); }} aria-current={active ? "step" : undefined}
                  className={`relative flex h-full w-full flex-col overflow-hidden rounded-[4px] border border-white/20 bg-white/[0.04] p-5 text-left transition-colors duration-300 ${active ? "md:border-gold md:bg-gold/10" : i < s ? "" : "md:border-white/10 md:bg-transparent md:hover:border-white/30"}`}>
                  <span className={`font-mono text-[13px] text-gold ${active ? "" : "md:text-white/60"}`}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="mt-4 text-[15px] font-medium leading-snug text-white">{st.title}</span>
                  <span className="mt-2 text-[13px] leading-relaxed text-white/60">{st.body}</span>
                  {active && running && <span key={`p${s}`} aria-hidden className="md-progress absolute inset-x-0 bottom-0 hidden h-0.5 origin-left bg-gold md:block" style={{ animationDuration: `${STEP_MS}ms` }} />}
                </button>
                {i < STEPS.length - 1 && <span aria-hidden className="absolute -right-[11px] top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-night text-gold xl:grid"><ArrowRight className="h-3 w-3" /></span>}
              </li>
            );
          })}
        </ol>
      </div>
      <style>{`.md-progress{animation-name:md-grow;animation-timing-function:linear}@keyframes md-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
    </section>
  );
}
