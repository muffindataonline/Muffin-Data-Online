import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { NAV, CTA, isGroup } from "@/config/site";

const linkCls = "whitespace-nowrap rounded-[4px] px-2.5 py-2 text-[14px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white";

function Dropdown({ group }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const hoverOpenedAt = useRef(0);
  const { pathname } = useLocation();
  const active = group.items.some((i) => pathname === i.to);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onDoc = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, []);
  return (
    <div ref={ref} className="relative" onMouseEnter={() => { hoverOpenedAt.current = Date.now(); setOpen(true); }} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => {
        // A click right after hover-open (desktop) should keep it open, not toggle it shut.
        if (Date.now() - hoverOpenedAt.current < 400) return setOpen(true);
        setOpen((o) => !o);
      }} className={`${linkCls} inline-flex items-center gap-1 ${active ? "bg-white/10 text-white" : ""}`}>
        {group.label}<ChevronDown aria-hidden className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.15 }} className={`absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 ${group.wide ? "w-[560px]" : "w-80"}`}>
            <ul className={`card p-2 shadow-[var(--shadow-lift)] ${group.wide ? "grid grid-cols-2" : ""}`}>
              {group.items.map((i) => (
                <li key={i.to}>
                  <NavLink to={i.to} className={({ isActive }) => `block rounded-md transition hover:bg-canvas ${group.wide ? "px-3 py-2" : "px-4 py-3"} ${isActive ? "bg-canvas" : ""}`}>
                    <span className="block text-sm font-semibold text-ink">{i.label}</span>
                    {i.description && <span className="mt-0.5 block text-xs text-muted">{i.description}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();

  useEffect(() => setOpen(false), [pathname, hash]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);

  return (
    <header className={`sticky top-0 z-50 border-b transition-all duration-300 ${scrolled ? "border-white/10 bg-night/95 backdrop-blur-xl" : "border-white/5 bg-night"}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <div className="container-x flex h-[72px] items-center justify-between gap-6">
        <Logo light className="h-[24px] sm:h-[26px]" />
        <nav aria-label="Primary" className="hidden items-center gap-0.5 xl:flex">
          {NAV.map((n) =>
            isGroup(n) ? <Dropdown key={n.label} group={n} /> : (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `${linkCls} ${isActive ? "bg-white/10 text-white" : ""}`}>{n.label}</NavLink>
            ),
          )}
        </nav>
        <div className="hidden items-center gap-2 xl:flex">
          <Link to={CTA.evaluate.to} className="hidden whitespace-nowrap rounded-[3px] px-3 py-2 font-mono text-[11.5px] font-medium uppercase tracking-[0.12em] text-white/80 transition hover:text-gold xl:inline-block">{CTA.evaluate.label}</Link>
          <Button to={CTA.sell.to} arrow className="whitespace-nowrap !px-4 !py-2.5">{CTA.sell.label}</Button>
        </div>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"} className="grid h-11 w-11 place-items-center rounded-[4px] border border-white/20 text-white xl:hidden">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div id="mobile-nav" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="absolute inset-x-0 top-[72px] z-50 h-[calc(100dvh-72px)] overflow-y-auto border-t border-line bg-canvas xl:hidden">
            <nav aria-label="Mobile" className="container-x flex flex-col py-6">
              {NAV.map((n) =>
                isGroup(n) ? (
                  <div key={n.label} className="border-b border-line py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-deep">{n.label}</p>
                    <div className={`mt-2 ${n.wide ? "grid grid-cols-2 gap-x-4" : "flex flex-col"}`}>
                      {n.items.map((i) => <Link key={i.to} to={i.to} className={`py-2 font-display font-medium text-ink ${n.wide ? "text-base" : "text-xl"}`}>{i.label}</Link>)}
                    </div>
                  </div>
                ) : (
                  <Link key={n.to} to={n.to} className="border-b border-line py-4 font-display text-2xl font-medium text-ink">{n.label === "Global acquisition" ? "Global data acquisition" : n.label}</Link>
                ),
              )}
              <Button to={CTA.sell.to} arrow className="mt-8">{CTA.sell.label}</Button>
              <Button to={CTA.evaluate.to} variant="ghost" className="mt-3">{CTA.evaluate.label}</Button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

