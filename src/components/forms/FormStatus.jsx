import { CheckCircle2, AlertTriangle } from "lucide-react";
import { SITE } from "@/config/site";

export function SuccessPanel({ title, children, refId }) {
  return (
    <div role="status" className="card flex flex-col items-center p-10 text-center sm:p-14">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-champagne-soft text-gold-deep"><CheckCircle2 className="h-8 w-8" /></span>
      <h2 className="mt-6 text-3xl">{title}</h2>
      <div className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{children}</div>
      {refId && <p className="mt-6 rounded-full bg-canvas px-4 py-1.5 text-xs font-semibold text-ink/70">Reference: {refId}</p>}
      <p className="mt-6 text-sm text-muted">Questions? <a className="font-medium text-gold-deep underline underline-offset-2" href={SITE.mailto}>{SITE.email}</a></p>
    </div>
  );
}

export function ErrorBanner({ message }) {
  return (
    <div role="alert" className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> <p>{message}</p>
    </div>
  );
}
