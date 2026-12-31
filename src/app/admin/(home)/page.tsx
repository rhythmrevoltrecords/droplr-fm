import { Suspense } from "react";
import Link from "next/link";
import { DueWorkCard } from "@/components/admin/due-work-card";
import { CreateLinkModal } from "@/components/admin/create-link-modal";
import { GuideSlot } from "@/components/admin/guide-slot";
import { AnalyticsPanels, RangeTabs } from "@/components/admin/stats-panels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarDays } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { getStats, releaseTotals, statsRange } from "@/lib/analytics";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { planOf, releaseWindowStart } from "@/lib/plans";
import { grantedReleaseWhere, grantsFor } from "@/lib/roster-grant";
import { GrantedReleases } from "@/components/admin/granted-releases";
import { publicReleaseUrl } from "@/lib/releases";
import { SITE_URL } from "@/lib/env";
import { duePromoWork, openDueWork } from "@/lib/promo-reminders";
import { formatInTz, isReleased } from "@/lib/time";
import { fmtNum, pct } from "@/lib/utils";
import { InstallApp } from "@/components/admin/install-app";

export default async function AdminHome(
  props: { searchParams: Promise<{ days?: string; welcome?: string; password?: string; verified?: string }> }
) {
  const searchParams = await props.searchParams;
  const user = await requireUser("label");
  const maxDays = planOf(user.organization.plan).insightsDays;
  const days = statsRange(searchParams.days, maxDays);
  const releases = await prisma.release.findMany({
    where: { organizationId: user.organizationId },
    orderBy: { releaseDate: "desc" },
    include: { artist: { select: { artistName: true, email: true } } },
  });
  const ids = releases.map((r) => r.id);
  // Download gates live in the same table but get their own list below: a stems pack has no release
  // date, no pre-saves and no streaming links, so the release columns would all be wrong for it.
  const releaseRows = releases.filter((r) => r.kind === "release");
  const gateRows = releases.filter((r) => r.kind === "download");
  // Grants go in the same Promise.all rather than after it: almost every account has none, and
  // a serial round trip to find that out is a round trip every label pays for nothing.
  // Analytics is the heaviest query and nothing above it depends on the result, so it streams
  // separately: the release table paints as soon as its own data lands instead of waiting for
  // the heatmap, the source table and the platform breakdown to finish.
  const [totals, allDueWork, grants, gateDone] = await Promise.all([
    releaseTotals(ids),
    duePromoWork(user.organizationId),
    grantsFor(user.id),
    gateRows.length
      ? prisma.gateUnlock.groupBy({ by: ["releaseId"], where: { releaseId: { in: gateRows.map((r) => r.id) }, completedAt: { not: null } }, _count: { _all: true } })
      : Promise.resolve([]),
  ]);
  // Only what came due since this login last closed the card; the plan itself still lists the rest.
  const dueWork = openDueWork(allDueWork, user.dueWorkClosedAt);
  const gotFile = new Map(gateDone.map((g) => [g.releaseId, g._count._all]));

  // Releases another label puts out under this artist's name, through an accepted roster link.
  // Never mixed into `releases`: everything below assumes the caller owns what it's looking at,
  // and a granted release is read-only.
  const grantWhere = grantedReleaseWhere(user.id, grants);
  const grantedRows = grantWhere
    ? await prisma.release.findMany({
        where: grantWhere,
        orderBy: { releaseDate: "desc" },
        include: { organization: true, linkVariants: { where: { isActive: true } } },
      })
    : [];
  const grantedTotals = grantedRows.length ? await releaseTotals(grantedRows.map((r) => r.id)) : new Map();
  const granted = grantedRows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    artistName: r.artistName,
    coverUrl: r.coverUrl,
    releaseDate: r.releaseDate,
    // The label's own URL, not this artist's — a granted release lives on the label's domain.
    url: publicReleaseUrl(r.organization, r.slug, SITE_URL),
    labelName: r.organization.name,
    timezone: r.organization.timezone,
    variants: r.linkVariants.map((v) => ({ slug: v.slug })),
    totals: grantedTotals.get(r.id) ?? { views: 0, clicks: 0, presaves: 0, viewers: 0, clickers: 0 },
  }));
  const org = user.organization;
  const location = (org.locationLabel || "Local").toUpperCase();
  const plan = planOf(user.organization.plan);
  const windowStart = releaseWindowStart();
  // Download gates have their own cap, so they must not count toward the release allowance.
  const atLimit = releases.filter((r) => r.kind === "release" && r.createdAt >= windowStart).length >= plan.releases;

  return (
    <div className="space-y-8">
      <InstallApp />
      {searchParams.password === "reset" && <Card className="border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">Password updated. You&apos;re signed in, and every other device has been signed out.</Card>}
      {searchParams.verified && <Card className="border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">Email confirmed. Thanks!</Card>}
      {searchParams.welcome && (
        <Card className="border-primary/40 bg-primary/10 p-4 text-sm">
          {org.kind === "artist"
            ? <>Welcome to droplr.fm. Paste a Spotify link to create your first release: you&apos;ll get a pre-save page, a promo plan with dated steps and share graphics. Fill in your <Link className="underline" href="/admin/artists">profile</Link> while you&apos;re here.</>
            : <>Welcome to droplr.fm. Paste a Spotify link to create your first release, then invite artists from <Link className="underline" href="/admin/artists">Roster</Link>.</>}
        </Card>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Releases</h1>
          <p className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {org.logoUrl && <img src={org.logoUrl} alt="" className="h-5 w-5 rounded object-cover ring-1 ring-border" />}
            <span>{org.name} · {releaseRows.length} release{releaseRows.length === 1 ? "" : "s"}</span>
            {atLimit && <Link href="/admin/settings/billing" className="text-xs text-violet-400 underline">{plan.name} limit reached · Upgrade</Link>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline"><Link href="/admin/calendar"><CalendarDays /> Calendar</Link></Button>
          <CreateLinkModal releaseLimitReached={atLimit} />
        </div>
      </div>

      {dueWork.length > 0 && (
        <DueWorkCard through={dueWork[dueWork.length - 1].due.toISOString()}>
          <div className="flex items-center justify-between gap-3 pb-2 pl-4 pr-12 pt-4 sm:pl-5">
            <h2 className="text-sm font-semibold">
              {dueWork.length === 1 ? "1 thing due on a release plan" : `${dueWork.length} things due on release plans`}
            </h2>
            <Link href={`/admin/releases/${dueWork[0].releaseId}?tab=promo`} className="shrink-0 text-sm font-medium text-violet-400 hover:text-violet-300">
              Open the plan
            </Link>
          </div>
          <ul className="divide-y divide-border/60 text-sm">
            {dueWork.slice(0, 4).map((t) => (
              <li key={`${t.releaseId}-${t.key}`}>
                <Link href={`/admin/releases/${t.releaseId}?tab=promo`} className="flex items-baseline gap-3 px-4 py-2.5 hover:bg-violet-500/[0.06] sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="text-foreground">{t.title}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{t.releaseTitle}{t.assignee !== "both" ? ` · ${t.assignee === "artist" ? "Artist" : "Label"}` : ""}</span>
                  </span>
                  {t.overdue && <span className="shrink-0 text-xs font-medium text-rose-300">Overdue</span>}
                </Link>
              </li>
            ))}
          </ul>
          {dueWork.length > 4 && <p className="border-t border-border/60 px-4 py-2.5 text-xs text-muted-foreground sm:px-5">and {dueWork.length - 4} more</p>}
        </DueWorkCard>
      )}

      {!releases.length && <GuideSlot guide="walkthrough" />}

      {/* Phones: one card per release (a 9-column table is unreadable at 390px). */}
      <div className="grid gap-3 md:grid-cols-2 xl:hidden">
        {releaseRows.map((r) => {
          const t = totals.get(r.id)!;
          return (
            <Card key={r.id} className="p-3">
              <Link href={`/admin/releases/${r.id}`} className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.coverUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{r.title}</div>
                  <div className="truncate text-sm text-muted-foreground">{r.artist?.artistName ?? r.artistName}</div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    {isReleased(r.releaseDate) ? <Badge variant="success">Live</Badge> : <Badge variant="warning">Pre-save</Badge>}
                    <span>{formatInTz(r.releaseDate, org.timezone, { dateStyle: "medium" })}</span>
                  </div>
                </div>
              </Link>
              <dl className="mt-3 grid grid-cols-4 gap-1 border-t pt-3 text-center">
                {[["Views", fmtNum(t.views)], ["Clicks", fmtNum(t.clicks)], ["Click rate", pct(Math.min(t.clickers, t.viewers), t.viewers)], ["Pre-saves", fmtNum(t.presaves)]].map(([k, v]) => (
                  <div key={k}><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
                ))}
              </dl>
            </Card>
          );
        })}
        {!releaseRows.length && <Card className="py-10 text-center text-sm text-muted-foreground">No releases yet.</Card>}
      </div>

      <Card className="hidden p-0 xl:block">
        <Table>
          <THead>
            <TR><TH>Release</TH><TH>Artist</TH><TH>Date ({location})</TH><TH>Public link</TH><TH>Status</TH><TH className="text-right">Views</TH><TH className="text-right">Clicks</TH><TH className="text-right" title="Share of visitors who tapped a store link">Click rate</TH><TH className="text-right">Pre-saves</TH></TR>
          </THead>
          <TBody>
            {releaseRows.map((r) => {
              const t = totals.get(r.id)!;
              return (
                <TR key={r.id}>
                  <TD>
                    <Link href={`/admin/releases/${r.id}`} className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.coverUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
                      <span className="font-medium hover:underline">{r.title}</span>
                    </Link>
                  </TD>
                  <TD className="text-muted-foreground">{r.artist?.artistName ?? r.artistName}</TD>
                  <TD className="whitespace-nowrap text-muted-foreground">{formatInTz(r.releaseDate, org.timezone, { dateStyle: "medium" })}</TD>
                  <TD className="max-w-[220px]">
                    <a href={`/${org.slug}/${r.slug}?preview=1`} target="_blank" rel="noreferrer" className="block truncate font-mono text-xs text-muted-foreground hover:text-foreground hover:underline" title="Open public page (preview: not counted as a view)">
                      /{org.slug}/{r.slug}
                    </a>
                  </TD>
                  <TD>{isReleased(r.releaseDate) ? <Badge variant="success">Live</Badge> : <Badge variant="warning">Pre-save</Badge>}</TD>
                  <TD className="text-right tabular-nums">{fmtNum(t.views)}</TD>
                  <TD className="text-right tabular-nums">{fmtNum(t.clicks)}</TD>
                  <TD className="text-right tabular-nums">{pct(Math.min(t.clickers, t.viewers), t.viewers)}</TD>
                  <TD className="text-right tabular-nums">{fmtNum(t.presaves)}</TD>
                </TR>
              );
            })}
            {!releaseRows.length && <TR><TD colSpan={9} className="py-12 text-center text-muted-foreground">No releases yet.</TD></TR>}
          </TBody>
        </Table>
      </Card>

      {gateRows.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Download gates</h2>
            <Link href="/admin/downloads" className="text-sm text-muted-foreground hover:text-foreground hover:underline">All downloads</Link>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:hidden">
            {gateRows.map((r) => {
              const t = totals.get(r.id)!;
              return (
                <Card key={r.id} className="p-3">
                  <Link href={`/admin/releases/${r.id}`} className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.coverUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{r.title}</div>
                      <div className="truncate text-sm text-muted-foreground">{r.artist?.artistName ?? r.artistName}</div>
                      <div className="mt-1">{r.isPublic ? <Badge variant="success">Live</Badge> : <Badge variant="warning">Off</Badge>}</div>
                    </div>
                  </Link>
                  <dl className="mt-3 grid grid-cols-2 gap-1 border-t pt-3 text-center">
                    {[["Views", fmtNum(t.views)], ["Got the file", fmtNum(gotFile.get(r.id) ?? 0)]].map(([k, v]) => (
                      <div key={k}><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
                    ))}
                  </dl>
                </Card>
              );
            })}
          </div>

          <Card className="hidden p-0 xl:block">
            <Table>
              <THead>
                <TR><TH>Download</TH><TH>Artist</TH><TH>Public link</TH><TH>Status</TH><TH className="text-right">Views</TH><TH className="text-right">Got the file</TH></TR>
              </THead>
              <TBody>
                {gateRows.map((r) => {
                  const t = totals.get(r.id)!;
                  return (
                    <TR key={r.id}>
                      <TD>
                        <Link href={`/admin/releases/${r.id}`} className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={r.coverUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
                          <span className="font-medium hover:underline">{r.title}</span>
                        </Link>
                      </TD>
                      <TD className="text-muted-foreground">{r.artist?.artistName ?? r.artistName}</TD>
                      <TD className="max-w-[220px]">
                        <a href={`/${org.slug}/${r.slug}?preview=1`} target="_blank" rel="noreferrer" className="block truncate font-mono text-xs text-muted-foreground hover:text-foreground hover:underline" title="Open public page (preview: not counted as a view)">
                          /{org.slug}/{r.slug}
                        </a>
                      </TD>
                      <TD>{r.isPublic ? <Badge variant="success">Live</Badge> : <Badge variant="warning">Off</Badge>}</TD>
                      <TD className="text-right tabular-nums">{fmtNum(t.views)}</TD>
                      <TD className="text-right tabular-nums">{fmtNum(gotFile.get(r.id) ?? 0)}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </Card>
        </section>
      )}

      <GrantedReleases releases={granted} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{org.kind === "artist" ? "Analytics" : "Label analytics"}</h2>
          <RangeTabs base="/admin" days={days} maxDays={maxDays} />
        </div>
        <Suspense fallback={<PanelsSkeleton />}>
          <AnalyticsSection ids={ids} days={days} timezone={org.timezone} showArtists={org.kind !== "artist"} />
        </Suspense>
      </section>
    </div>
  );
}

/** Streams in after the release table. Its own await, so it never delays what sits above it. */
async function AnalyticsSection(
  { ids, days, timezone, showArtists }: { ids: string[]; days: Parameters<typeof getStats>[1]; timezone: string; showArtists: boolean },
) {
  const stats = await getStats(ids, days, timezone);
  return <AnalyticsPanels stats={stats} showArtists={showArtists} />;
}

/** Holds the same vertical space the panels take, so nothing jumps when they arrive. */
function PanelsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="h-[88px] animate-pulse bg-muted/30" />
        ))}
      </div>
      <Card className="h-[260px] animate-pulse bg-muted/30" />
    </div>
  );
}
