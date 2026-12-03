import { Link } from "react-router-dom";

// Literal paths (not template strings) so the preview build can inline them.
const SRC = {
  dark: { x1: "/logo.png", x2: "/logo@2x.png" },
  light: { x1: "/logo-light.png", x2: "/logo-light@2x.png" },
};

/** Brand logo. `light` = white "Muffin" for dark backgrounds. */
export function Logo({ className = "h-7", light = false }) {
  const s = light ? SRC.light : SRC.dark;
  return (
    <Link to="/" aria-label="Muffin Data — home" className="inline-flex shrink-0 items-center">
      <img src={s.x1} srcSet={`${s.x1} 1x, ${s.x2} 2x`} alt="Muffin Data" width={560} height={80} className={`w-auto ${className}`} />
    </Link>
  );
}
