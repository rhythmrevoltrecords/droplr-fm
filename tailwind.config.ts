import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  // hover: utilities only apply on a real mouse/trackpad, so a tap on a phone never leaves a
  // hover style stuck on. Compiles to @media (hover: hover) and (pointer: fine).
  future: { hoverOnlyWhenSupported: true },
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem", screens: { "2xl": "1200px" } },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
      },
      // Concentric corners: a rounded thing inside a rounded thing gets
      //   inner = outer - border - padding, never below half the outer radius,
      // when the padding is small enough (<= 12px) that the child sits near the corner.
      // e.g. rounded-lg (12) with border 1 + p-1 (4) -> inner 7. `npm run check:corners` enforces it.
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)" },
      // Motion curves. Entering/leaving: out. Moving across the screen: in-out. No built-in keywords,
      // and nothing eases in. DEFAULT is what a bare `transition` uses.
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(.16,1,.3,1)",
        out: "cubic-bezier(.16,1,.3,1)",
        "in-out": "cubic-bezier(.65,0,.35,1)",
      },
      fontFamily: { sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"] },
    },
  },
  plugins: [animate],
};
export default config;
