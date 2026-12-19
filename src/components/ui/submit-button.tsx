"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "./button";

/**
 * A submit button for plain HTML forms (method="post" action="/api/…") that shows it was pressed:
 * spinner + disabled from the moment the browser accepts the submit until the next page arrives.
 *
 * Listens for the form's own submit event, so it only reacts once built-in validation has passed
 * (an empty required field never leaves it stuck spinning). Disabling it a tick later keeps the
 * button's own value in the submitted form data. Resets when the page comes back from the
 * back/forward cache, so Back never shows a dead spinner.
 */
export function SubmitButton({ children, pendingLabel, disabled, ...props }: ButtonProps & { pendingLabel?: React.ReactNode }) {
  const ref = React.useRef<HTMLButtonElement>(null);
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const onSubmit = (e: SubmitEvent) => {
      if (e.defaultPrevented) return;
      setTimeout(() => setPending(true), 0);
    };
    const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) setPending(false); };
    form.addEventListener("submit", onSubmit);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      form.removeEventListener("submit", onSubmit);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return (
    <Button ref={ref} type="submit" disabled={disabled || pending} aria-busy={pending || undefined} {...props}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
