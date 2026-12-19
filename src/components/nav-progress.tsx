"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Thin bar across the top of the screen while a client-side navigation is on its way, so a tapped
 * link answers at once instead of sitting still until the next page renders.
 *
 * Used instead of loading.tsx skeletons on the admin detail pages: those deliberately don't stream,
 * so notFound() can still send a real 404 (see app/admin/(home)/loading.tsx). This bar changes nothing
 * about the response. White with mix-blend-difference so it shows on any label's page colours.
 */
function Bar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle");
  const timers = React.useRef<number[]>([]);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  // Route changed: finish the bar.
  React.useEffect(() => {
    setState((s) => {
      if (s !== "loading") return s;
      clear();
      timers.current.push(window.setTimeout(() => setState("idle"), 250));
      return "done";
    });
  }, [pathname, searchParams]);

  React.useEffect(() => {
    // Capture phase: next/link calls preventDefault() on every click it handles (it navigates itself),
    // so by the time a bubbling listener runs, a real navigation looks identical to a cancelled click.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target && a.target !== "_self" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      // Same page, or only the #hash changes: nothing to wait for.
      if (url.pathname === location.pathname && url.search === location.search) return;
      clear();
      setState("loading");
      // Never leave it hanging if a navigation is cancelled or errors.
      timers.current.push(window.setTimeout(() => setState("idle"), 10_000));
    };
    document.addEventListener("click", onClick, true);
    return () => { document.removeEventListener("click", onClick, true); clear(); };
  }, []);

  if (state === "idle") return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[2px] mix-blend-difference">
      <div
        className="nav-progress-fill h-full bg-white"
        style={{
          width: state === "done" ? "100%" : "85%",
          opacity: state === "done" ? 0 : 1,
          transition: state === "done" ? "width 150ms ease-out, opacity 200ms 100ms" : "width 8s cubic-bezier(0.1, 0.9, 0.2, 1)",
          animation: state === "loading" ? "nav-progress-in 8s cubic-bezier(0.1, 0.9, 0.2, 1)" : undefined,
        }}
      />
      <style>{`@keyframes nav-progress-in{from{width:0}to{width:85%}}@media (prefers-reduced-motion:reduce){.nav-progress-fill{animation:none!important;transition:none!important}}`}</style>
    </div>
  );
}

export function NavProgress() {
  return (
    <React.Suspense fallback={null}>
      <Bar />
    </React.Suspense>
  );
}
