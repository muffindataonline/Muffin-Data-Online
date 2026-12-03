import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const styles = {
  primary: "bg-gold text-ink border border-gold hover:bg-gold-deep hover:border-gold-deep hover:text-white",
  dark: "bg-ink text-white border border-ink hover:bg-black",
  ghost: "border border-ink/25 bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-white",
  light: "border border-white/30 bg-transparent text-white hover:bg-white hover:text-ink",
};

/** Square, uppercase-label buttons. Gold = primary CTA. */
export function Button({ to, state, href, children, variant = "primary", arrow = false, className = "", type = "button", disabled, onClick }) {
  const cls = `group inline-flex sm:whitespace-nowrap items-center justify-center gap-3 rounded-[3px] px-6 py-3.5 font-mono text-[12px] font-medium uppercase tracking-[0.14em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${styles[variant]} ${className}`;
  const inner = (
    <>
      {children}
      {arrow && <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
    </>
  );
  if (to) return <Link to={to} state={state} className={cls} onClick={onClick}>{inner}</Link>;
  if (href) return <a href={href} className={cls}>{inner}</a>;
  return <button type={type} className={cls} disabled={disabled} onClick={onClick}>{inner}</button>;
}
