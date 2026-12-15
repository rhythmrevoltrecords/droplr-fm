import { Sparkles } from "lucide-react";
import Link from "next/link";
import { DashboardGlow } from "@/components/admin/dashboard-glow";
import { MobileNav, SidebarNav } from "@/components/admin/nav-links";
import { ProductTour } from "@/components/admin/product-tour";
import { FeedbackButton } from "@/components/feedback/feedback-forms";
import { Logo } from "@/components/marketing/logo";
import { Badge } from "@/components/ui/badge";
import { copyrightLine } from "@/lib/legal";
import { planOf } from "@/lib/plans";
import type { TourStep } from "@/lib/tour";
import { cn } from "@/lib/utils";

/** A nav entry. `tab` puts it on the phone tab bar (four of them); `group` is its heading in the sidebar and the phone's More sheet. */
export type NavItem = { href: string; label: string; tour?: string; tab?: boolean; group?: string };

export type ShellOrg = { name: string; plan: string; logoUrl?: string | null; themePreference?: string | null; accentColor?: string | null; dashboardGlow?: boolean | null };

export function themeClass(pref: string | null | undefined) {
  return pref === "light" ? "theme-light" : pref === "system" ? "theme-system" : "theme-dark";
}

/** Admin + artist dashboard chrome. Theme follows Organization.themePreference (dark by default). */
export function AppShell({ user, nav, children, billingHref, accountHref, feedbackHref, feedbackUnread = false, tour }: { user: { email: string; role: string; artistName: string | null; organization: ShellOrg }; nav: NavItem[]; children: React.ReactNode; /** Label admins only: plan badge links here, and Free shows an Upgrade button. */ billingHref?: string; /** Account page (password, sessions); the name in the header links here. */ accountHref?: string; /** Feedback page; the dot shows when the droplr.fm team has replied. */ feedbackHref?: string; feedbackUnread?: boolean; /** First-login walkthrough: omit once the user has finished or skipped it. */ tour?: TourStep[] }) {
  const org = user.organization;
  const plan = planOf(org.plan).name;
  const orgName = accountHref ? (
    <Link href={accountHref} className="truncate hover:text-foreground" title={`${user.email} · Account`}>{org.name}</Link>
  ) : (
    <span className="truncate">{org.name}</span>
  );
  const planChip = billingHref && plan === "Free" ? (
    <Link
      href={billingHref}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-violet-600 px-3 text-xs font-semibold text-white shadow-[0_4px_16px_-4px_rgba(124,58,237,0.7)] hover:bg-violet-500"
    >
      <Sparkles className="h-3.5 w-3.5" aria-hidden /> Upgrade
    </Link>
  ) : billingHref ? (
    <Link href={billingHref} title="Plan & billing"><Badge variant="secondary" className="hover:bg-secondary/70">{plan}</Badge></Link>
  ) : (
    <Badge variant="secondary">{plan}</Badge>
  );
  const logout = <form method="post" action="/api/auth/logout"><button className="text-muted-foreground hover:text-foreground">Log out</button></form>;
  return (
    <div className={cn(themeClass(org.themePreference), "relative isolate min-h-dvh bg-background text-foreground max-lg:pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pl-60", org.dashboardGlow !== false && "glow-on")}>
      {org.dashboardGlow !== false && <DashboardGlow accent={org.accentColor} />}
      {/* Laptop and up: every section in a sidebar, the account at its foot. */}
      <aside
        className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-background/75 backdrop-blur-xl lg:flex"
        style={org.accentColor ? { borderTop: `2px solid ${org.accentColor}` } : undefined}
      >
        <div className="flex h-16 shrink-0 items-center px-6">
          <Logo href={nav[0]?.href ?? "/"} priority />
        </div>
        <SidebarNav nav={nav} />
        <div className="shrink-0 space-y-3 border-t px-4 py-4 text-sm">
          <div className="flex min-w-0 items-center gap-2.5 text-muted-foreground">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {org.logoUrl ? <img src={org.logoUrl} alt="" className="h-7 w-7 shrink-0 rounded-md object-cover ring-1 ring-border" /> : null}
            <span className="flex min-w-0 flex-1">{orgName}</span>
            {planChip}
          </div>
          <div className="flex items-center justify-between gap-3">
            {feedbackHref ? <FeedbackButton href={feedbackHref} unread={feedbackUnread} /> : <span />}
            {logout}
          </div>
        </div>
      </aside>
      {/* Phones and tablets: a slim bar; sections live on the tab bar at the bottom. */}
      <header
        // Home Screen app (status bar is translucent): keep the header below the clock / Dynamic Island.
        className="sticky top-0 z-30 border-b bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden"
        style={org.accentColor ? { borderTop: `2px solid ${org.accentColor}` } : undefined}
      >
        <div className="container flex h-14 items-center gap-4">
          <Logo href={nav[0]?.href ?? "/"} priority />
          <div className="ml-auto flex min-w-0 items-center gap-3 text-sm">
            <span className="hidden min-w-0 items-center gap-2 text-muted-foreground sm:flex">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {org.logoUrl && <img src={org.logoUrl} alt="" className="h-6 w-6 shrink-0 rounded object-cover ring-1 ring-border" />}
              {orgName}
            </span>
            {planChip}
            {feedbackHref && <FeedbackButton href={feedbackHref} unread={feedbackUnread} />}
            {logout}
          </div>
        </div>
      </header>
      <main className="container relative py-6 sm:py-8 lg:px-10 lg:py-10">{children}</main>
      {tour && tour.length > 0 && <ProductTour steps={tour} />}
      <footer className="container relative lg:px-10 flex flex-col gap-2 border-t pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>{copyrightLine()}</span>
        <nav aria-label="Legal" className="flex flex-wrap gap-4">
          <Link href="/legal/terms" className="hover:text-foreground">Terms</Link>
          <Link href="/legal/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/legal/data-processing" className="hover:text-foreground">Data processing</Link>
          <a href="/contact?need=account" className="hover:text-foreground">Support</a>
        </nav>
      </footer>
      {/* Outside the header on purpose: its backdrop-blur would become the containing block of a fixed bar. */}
      <MobileNav nav={nav} />
    </div>
  );
}
