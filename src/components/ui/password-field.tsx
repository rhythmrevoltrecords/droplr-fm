"use client";
import { Eye, EyeOff, Wand2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { isCommonPassword, MAX_PASSWORD, MAX_PASSWORD_BYTES, MIN_PASSWORD, passwordScore, suggestPassword } from "@/lib/password-rules";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  name?: string;
  /** "new": sign-up / reset / change: strength outline, common-password warning, Suggest one. "signin": show/hide only. */
  mode: "new" | "signin";
  required?: boolean;
  autoFocus?: boolean;
  /** Controlled use (the change-password form). Without it the field keeps its own value and posts with the form. */
  value?: string;
  onChange?: (v: string) => void;
  /** Used for the "contains your email" check. Without it, the form's email field is read if there is one. */
  email?: string | null;
  /** id of a "confirm password" input to fill in too when a password is suggested. */
  confirmId?: string;
};

/** Outline offset outside the field's border. The field is rounded-lg (12px), so the outline is 12 + 3 = 15. */
const GAP = 3;
const RADIUS = 12 + GAP;

/**
 * Password input with a show/hide button and, for new passwords, a strength outline that traces
 * round the field as it gets stronger and closes into one full shape when it's strong. There is no
 * "weak/strong" word on screen; an sr-only live message says the same thing for screen readers.
 *
 * Monospace, so revealing turns each dot into its letter in place without the text jumping.
 * Errors wait until the field is left (reward early, punish late), except a common password,
 * which is worth flagging while they type. The server checks the same rules (lib/password-rules).
 */
export function PasswordField({ id, name, mode, required, autoFocus, value, onChange, email, confirmId }: Props) {
  const [own, setOwn] = useState("");
  const pw = value ?? own;
  const set = (v: string) => { if (value === undefined) setOwn(v); onChange?.(v); };
  const [shown, setShown] = useState(false);
  const [left, setLeft] = useState(false);
  const [formEmail, setFormEmail] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const msgId = useId();
  // The outline is drawn from the field's measured size (no SVG pathLength or calc() in geometry,
  // which not every Safari handles).
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || mode !== "new") return;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth + GAP * 2, h: el.offsetHeight + GAP * 2 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  // The sign-up form's email box sits above this one; read it when it changes.
  useEffect(() => {
    if (email !== undefined) return;
    const el = ref.current?.form?.elements.namedItem("email");
    if (!(el instanceof HTMLInputElement)) return;
    const read = () => setFormEmail(el.value || null);
    read();
    el.addEventListener("input", read);
    return () => el.removeEventListener("input", read);
  }, [email]);
  const who = email ?? formEmail;

  const isNew = mode === "new";
  const score = isNew ? passwordScore(pw, who) : 0;
  const common = isNew && pw.length >= 4 && isCommonPassword(pw, who);
  const tooShort = isNew && left && pw.length > 0 && pw.length < MIN_PASSWORD;
  const spoken = !isNew || !pw ? "" : common ? "That's a commonly used password." : `Password strength ${score} of 4${score === 4 ? ", strong" : ""}.`;

  function suggest() {
    const s = suggestPassword();
    set(s);
    setShown(true);
    setLeft(false);
    if (confirmId) {
      // Works for a plain input and a React-controlled one: set through the native setter, then tell React.
      const c = document.getElementById(confirmId);
      if (c instanceof HTMLInputElement) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(c, s);
        c.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    ref.current?.focus();
  }

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <input
          ref={ref}
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          required={required}
          minLength={isNew ? MIN_PASSWORD : undefined}
          maxLength={isNew ? MAX_PASSWORD_BYTES : MAX_PASSWORD}
          autoFocus={autoFocus}
          autoComplete={isNew ? "new-password" : "current-password"}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={pw}
          onChange={(e) => set(e.target.value)}
          onBlur={() => setLeft(true)}
          aria-invalid={common || tooShort || undefined}
          aria-describedby={msgId}
          // Its own focus indicator is a border colour, not a ring: a ring would sit on top of the strength outline.
          className="flex h-11 w-full rounded-lg border border-input bg-background/60 py-2 pl-3 pr-12 font-mono text-sm tracking-wide placeholder:text-muted-foreground focus-visible:border-violet-400 focus-visible:outline-none"
        />
        {isNew && size && (() => {
          // Stroke centred 1px inside the box; perimeter of a rounded rect = 2(w+h) - (8 - 2π)r.
          const w = size.w - 2, h = size.h - 2, r = RADIUS - 1;
          const perimeter = 2 * (w + h) - (8 - 2 * Math.PI) * r;
          const drawn = (common ? 1 : score / 4) * perimeter;
          return (
            <svg aria-hidden width={size.w} height={size.h} className="pointer-events-none absolute" style={{ left: -GAP, top: -GAP }}>
              <rect
                x={1} y={1} width={w} height={h} rx={r}
                fill="none"
                strokeWidth={2}
                strokeLinecap="round"
                className={cn("pw-outline", common ? "stroke-red-400" : score === 4 ? "stroke-emerald-400" : "stroke-violet-400")}
                // One dash the length of the strength, then a gap longer than the whole outline; full strength closes it.
                strokeDasharray={`${drawn} ${perimeter + 1}`}
                style={{ opacity: pw && drawn > 0 ? 1 : 0 }}
              />
            </svg>
          );
        })()}
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-controls={id}
          className="absolute right-0 top-0 grid h-11 w-11 place-items-center rounded-r-lg text-muted-foreground hover:text-foreground"
        >
          {shown ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      </div>
      <div id={msgId} className="min-h-5 text-xs">
        <span className="sr-only" aria-live="polite">{spoken}</span>
        {common ? (
          <span className="text-red-400">That&apos;s a commonly used password. A short phrase only you would think of is stronger.</span>
        ) : tooShort ? (
          <span className="text-red-400">At least {MIN_PASSWORD} characters.</span>
        ) : null}
      </div>
      {isNew && (
        <button type="button" onClick={suggest} className="hit-44 relative inline-flex items-center gap-1.5 text-xs font-medium text-violet-400 hover:text-violet-300">
          <Wand2 className="h-3.5 w-3.5" aria-hidden /> Suggest one
        </button>
      )}
    </div>
  );
}
