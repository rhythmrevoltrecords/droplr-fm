import Link from "next/link";
import { ExternalLink } from "lucide-react";

/**
 * The Visualiser tab: the visualiser app (public/visualiser, a static build) framed inside the
 * dashboard. Same origin, so the app reads the session through /api/visualiser/entitlement and
 * unlocks itself; this component only explains the plan and offers full screen.
 */
export function VisualiserFrame({ planName, unlimited, billingHref }: { planName: string; unlimited: boolean; billingHref?: string }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Visualiser</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unlimited
              ? `Included with your ${planName} plan: exports up to 4K with no droplr mark.`
              : "Free plan: exports up to 720p with a small “Powered by droplr.fm” mark. Any paid plan removes it and unlocks 1080p and 4K."}
            {!unlimited && billingHref && (
              <>
                {" "}
                <Link className="underline" href={billingHref}>See plans</Link>
              </>
            )}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Your music never leaves your computer: everything renders in your browser and nothing is uploaded. <Link className="underline" href="/legal/visualiser">Visualiser terms &amp; privacy</Link></p>
        </div>
        <a href="/visualiser/" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-secondary">
          Open full screen <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      </div>
      <iframe
        src="/visualiser/index.html?embed=1"
        title="Revolt Visualiser"
        className="w-full rounded-xl border bg-black"
        style={{ height: "calc(100dvh - 190px)", minHeight: 620 }}
        allow="fullscreen; clipboard-write"
      />
    </div>
  );
}
