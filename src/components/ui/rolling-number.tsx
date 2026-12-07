import { cn } from "@/lib/utils";

/**
 * A number that rolls its digits like an odometer when it changes, instead of swapping.
 *
 * An invisible copy of the text holds the width and the baseline, so nothing around it shifts.
 * Over it sits one strip of 0–9 per digit, each one line tall (1lh) and clipped, translated to
 * the current digit; when the value changes the strips slide (CSS transition, ease-in-out). Digits
 * are keyed from the right, so the units strip stays the units strip when 99 becomes 100.
 * Separators (, / % . :) are drawn as they are. Screen readers get the plain value only.
 * Reduced motion: the global rule zeroes the transition, so it just changes.
 *
 * No state or effects, so it renders on the server as well as inside client components.
 */
export function RollingNumber({ value, format, pad = 0, className }: { value: number; format?: (n: number) => string; pad?: number; className?: string }) {
  const text = format ? format(value) : String(value).padStart(pad, "0");
  const chars = [...text];
  return (
    <span className={cn("roll", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="invisible">{text}</span>
      <span aria-hidden className="roll-strips">
        {chars.map((c, i) => {
          const key = chars.length - i; // position from the right
          if (!/\d/.test(c)) return <span key={`s${key}`} className="roll-char">{c}</span>;
          return (
            <span key={`d${key}`} className="roll-col">
              <span style={{ transform: `translateY(${-Number(c) * 10}%)` }}>
                {DIGITS.map((d) => <span key={d}>{d}</span>)}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
