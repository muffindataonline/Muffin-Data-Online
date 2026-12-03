import { useState } from "react";
import { submitForm } from "@/lib/api";
import { trackFormSubmit } from "@/lib/analytics";

/**
 * Shared submit handler for react-hook-form forms.
 * Maps server-side field errors back onto the form and tracks success.
 */
export function useSubmission(kind, setError) {
  const [serverError, setServerError] = useState(null);
  const [doneId, setDoneId] = useState(null);
  const onSubmit = async (data) => {
    setServerError(null);
    const res = await submitForm(kind, data);
    if (res.ok) {
      setDoneId(res.id);
      trackFormSubmit(kind); // sends only the form type — never field values
      if (typeof window !== "undefined") window.scrollTo({ top: Math.max(0, (document.getElementById("form")?.offsetTop ?? 0) - 100), behavior: "smooth" });
    } else {
      if (res.fields) Object.entries(res.fields).forEach(([k, m]) => setError(k, { message: m }));
      setServerError(res.error);
    }
  };
  return { onSubmit, serverError, doneId };
}
