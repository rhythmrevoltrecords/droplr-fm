import { VerifyEmailBanner } from "@/components/admin/verify-email-banner";
import { AppShell } from "@/components/admin/app-shell";
import { tourSteps } from "@/lib/tour";
import { LegalUpdateNotice } from "@/components/admin/legal-update-notice";
import { DashboardNotices } from "@/components/admin/dashboard-notices";
import { messagesFor } from "@/lib/platform-messages";
import { requireUser } from "@/lib/auth";
import { LEGAL, needsReaccept, updatesSince } from "@/lib/legal";
import { prisma } from "@/lib/db";
import { NOINDEX } from "@/lib/seo";

export const dynamic = "force-dynamic";
// Signed-in pages: a plain tab title instead of the marketing tagline, and never indexed.
// Never indexed: signed in, or the URL itself is the credential. See lib/seo NEVER_INDEX.
export const metadata = { ...NOINDEX,
  title: { default: "Dashboard · droplr.fm", template: "%s · droplr.fm" },
  robots: { index: false, follow: false },
  // Installable as an app (Home Screen / Android install) for push notifications.
  manifest: "/app/manifest.webmanifest",
  appleWebApp: { capable: true, title: "droplr", statusBarStyle: "black-translucent" as const },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("artist");
  const feedbackUnread = (await prisma.feedbackThread.count({ where: { userId: user.id, unreadByUser: true } })) > 0;
  return <AppShell user={user} nav={[{ href: "/dashboard", label: "My releases", tour: "nav-releases", tab: true }, { href: "/dashboard/profile", label: "Profile", tour: "nav-profile", tab: true }, { href: "/dashboard/learn", label: "Knowledge", tour: "nav-knowledge", tab: true }, { href: "/dashboard/templates", label: "Templates", tour: "nav-templates", group: "Learn" }, { href: "/dashboard/visualiser", label: "Visualiser", tab: true }, { href: "/dashboard/account", label: "Account", group: "Account" }]} accountHref="/dashboard/account" feedbackHref="/dashboard/feedback" feedbackUnread={feedbackUnread} tour={user.tourDoneAt ? undefined : tourSteps("artistLogin")}>{needsReaccept(user.termsVersion) && <LegalUpdateNotice updates={updatesSince(user.termsVersion)} updated={LEGAL.updated} />}<DashboardNotices messages={await messagesFor(user)} />{!user.emailVerifiedAt && <VerifyEmailBanner email={user.email} />}{children}</AppShell>;
}
