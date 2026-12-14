import { hasBeta } from "@/lib/beta";
import Link from "next/link";
import { ScrollActiveIntoView } from "@/components/admin/nav-links";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { CopyButton } from "@/components/admin/copy-button";
import { LinkEditor } from "@/components/admin/link-editor";
import { StoreFinder } from "@/components/admin/store-finder";
import { ShareGraphics } from "@/components/admin/share-graphics";
import { ClipForgeLazy } from "@/components/admin/clip-forge-lazy";
import { MetadataFindings } from "@/components/admin/metadata-findings";
import { ContestSetup } from "@/components/admin/contest-setup";
import { ContestEntries } from "@/components/admin/contest-entries";
import { voteConcentration } from "@/lib/contest";
import { checkMetadata } from "@/lib/metadata-check";
import { exclusivityFindings, exclusivitySummary, exclusivityWindowOf, rulesKnownFor } from "@/lib/exclusivity";
import { ExclusivityFindings } from "@/components/admin/exclusivity-findings";
import { PromoPlan } from "@/components/admin/promo-plan";
import { SplitsEditor } from "@/components/admin/splits-editor";
import { royaltiesAllowed, sheetFor } from "@/lib/royalties-server";
import { bpsToPercent, partyState, type Role } from "@/lib/royalties";
import { AgreementsCard } from "@/components/admin/agreements-card";
import { contractsAllowed } from "@/lib/agreements-server";
import { artistLoginOf, clashesFor, planExtras, teamPlanning } from "@/lib/release-tasks-server";
import { clashSentence } from "@/lib/release-tasks";
import { AUTOMATIC, AUTOMATIC_DOWNLOAD, promoStepsFor, stepDate } from "@/lib/promo";
import { busiestHour } from "@/lib/analytics";
import { zonedDay } from "@/lib/time";
import { MILESTONES, shareVersion } from "@/lib/share-image";
import { PresaveTable } from "@/components/admin/presave-table";
import { ReleaseSettingsForm } from "@/components/admin/release-settings-form";
import { bioSocials, socialsFor } from "@/lib/bio-socials";
import { socialSource } from "@/lib/bio-socials-server";
import { InterestToggle } from "@/components/admin/interest-toggle";
import { ReportShare } from "@/components/admin/report-share";
import { AnalyticsPanels, RangeTabs } from "@/components/admin/stats-panels";
import { VariantManager } from "@/components/admin/variant-manager";
import { ReleaseLookEditor, type LookPreview } from "@/components/admin/release-look-editor";
import { bioFontOf, bioThemeOf } from "@/lib/bio-themes";
import { blurOf, iconStyleOf, pageModeOf } from "@/lib/page-look";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStats, statsRange } from "@/lib/analytics";
import { requireUser } from "@/lib/auth";
import { GuideSlot } from "@/components/admin/guide-slot";
import { prisma } from "@/lib/db";
import { lyricsOf } from "@/lib/lyrics";
import { SITE_URL } from "@/lib/env";
import { planOf } from "@/lib/plans";
import { DOWNLOAD_HIDDEN_TABS } from "@/lib/gate-steps";
import { gateStatsFor } from "@/lib/downloads";
import { publicReleaseUrl } from "@/lib/releases";
import { reportTokenFor } from "@/lib/report";
import { dateToZonedLocal, formatInTz, isReleased } from "@/lib/time";

const TABS = [
  { key: "links", label: "Links" },
  { key: "promo", label: "Promo plan" },
  { key: "variants", label: "Variants & QR" },
  { key: "analytics", label: "Analytics" },
  { key: "presaves", label: "Pre-saves" },
  { key: "share", label: "Share" },
  { key: "clip", label: "Clip" },
  { key: "contest", label: "Remix contest" },
  { key: "splits", label: "Splits" },
  { key: "look", label: "Look" },
  { key: "settings", label: "Settings" },
];

export default async function ReleaseDetail(
  props: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; days?: string; created?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const user = await requireUser("label");
  const release = await prisma.release.findFirst({
    where: { id: params.id, organizationId: user.organizationId },
    include: { links: { orderBy: { position: "asc" } }, linkVariants: { orderBy: { createdAt: "asc" } }, organization: true },
  });
  if (!release) notFound();
  const isDownload = release.kind === "download";
  const reportToken = reportTokenFor(release);
  const reportLink = reportToken ? `${SITE_URL}/report/${reportToken}` : null;
  // Splits are a label's record of who it pays: not on download gates, and not on an artist's own account.
  const tabs = (isDownload ? TABS.filter((t) => !DOWNLOAD_HIDDEN_TABS.includes(t.key)) : TABS).filter((t) => t.key !== "splits" || (!isDownload && release.organization.kind !== "artist" && hasBeta(release.organization, "royalties")));
  const tab = tabs.some((t) => t.key === searchParams.tab) ? searchParams.tab! : tabs[0].key;
  // Only the settings tab needs the roster, and its socials are only ever this organisation's own.
  const settingsArtists = tab === "settings"
    ? await prisma.artist.findMany({ where: { organizationId: user.organizationId }, orderBy: { name: "asc" }, select: { id: true, name: true, userId: true, status: true, socialLinks: true } })
    : null;
  const plan = planOf(release.organization.plan);
  const days = statsRange(searchParams.days, plan.insightsDays);
  const url = publicReleaseUrl(release.organization, release.slug, SITE_URL);
  const live = isReleased(release.releaseDate);

  // Two records out the same day, or the same artist twice in a fortnight. A warning, never a block.
  const clashes = isDownload ? [] : (await clashesFor(user.organizationId, release.organization.timezone, release.releaseDate, 30)).get(release.id) ?? [];

  const presaveCounts = await prisma.preSave.groupBy({ by: ["status"], where: { releaseId: release.id }, _count: { _all: true } });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={release.coverUrl} alt="" className="h-20 w-20 rounded-xl object-cover ring-1 ring-white/10" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-2xl font-semibold">{release.title}</h1>
            {isDownload
              ? <><Badge variant="secondary">Download gate</Badge>{release.isPublic ? <Badge variant="success">Live</Badge> : <Badge variant="warning">Off</Badge>}</>
              : live ? <Badge variant="success">Live</Badge> : <Badge variant="warning">Pre-save until {formatInTz(release.releaseDate, release.organization.timezone)} ({release.organization.locationLabel})</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{release.artistName}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="truncate rounded bg-secondary px-2 py-1 text-xs">{url}</code>
            <CopyButton value={url} />
            <Button asChild size="sm" variant="ghost"><a href={`${publicReleaseUrl({ slug: release.organization.slug, customDomain: null }, release.slug, "")}?preview=1`} target="_blank" rel="noreferrer"><ExternalLink /> Preview</a></Button>
            {isDownload && <Button asChild size="sm" variant="outline"><Link href={`/admin/downloads/${release.id}`}>Edit the gate</Link></Button>}
          </div>
        </div>
      </div>

      {searchParams.created && (
        <Card className="border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
          Release created. Add your Beatport, Traxsource and Bandcamp links below. Variants /ig, /tiktok and /bio are ready on the Variants tab.
        </Card>
      )}

      {clashes.length > 0 && (
        <Card role="status" className="border-amber-500/40 bg-amber-500/[0.08] p-4 text-sm">
          <p className="font-medium">This release is close to another one.</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
            {clashes.slice(0, 4).map((c) => <li key={c.otherId}><Link href={`/admin/releases/${c.otherId}`} className="underline">{clashSentence(c)}</Link></li>)}
          </ul>
          <p className="mt-2 text-muted-foreground">They&apos;ll compete for the same fans, playlists and inboxes. Move one in Settings if that isn&apos;t the plan, or check the <Link href="/admin/calendar" className="underline">calendar</Link>.</p>
        </Card>
      )}

      <ScrollActiveIntoView>
      <nav className="no-scrollbar flex gap-1 overflow-x-auto border-b snap-x snap-mandatory [&>*]:snap-start">
        {tabs.map((t) => (
          <Link key={t.key} data-active={tab === t.key} href={`/admin/releases/${release.id}?tab=${t.key}`} className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm ${tab === t.key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      </ScrollActiveIntoView>

      {tab === "links" && <GuideSlot guide="bio-link" />}
      {tab === "links" && (
        <Card>
          <CardHeader>
            <CardTitle>Platform links</CardTitle>
            <CardDescription>Drag to reorder, rename, change button text, or hide a link without deleting it. DJ stores sit alongside the streaming majors. {release.autoReResolve && !release.resolvedAt && (release.upc || release.isrc ? "Apple Music, Deezer, Spotify and TIDAL fill in automatically from the UPC/ISRC: checked daily in the two weeks before release, then hourly once it's out." : "Add the UPC or ISRC in Settings so store links can be found automatically.")}</CardDescription>
          </CardHeader>
          <CardContent>
            <LinkEditor saveUrl={`/api/admin/releases/${release.id}/links`} reresolveUrl={`/api/admin/releases/${release.id}/reresolve`} initial={release.links.map((l) => ({ id: l.id, platform: l.platform, url: l.url, title: l.title, buttonText: l.buttonText, icon: l.icon, iconUrl: l.iconUrl, visible: l.visible }))} />
          </CardContent>
        </Card>
      )}
      {tab === "links" && (
        <StoreFinder
          query={`${release.artistName} ${release.title.replace(/\s*-\s*(single|ep)$/i, "")}`}
          have={release.links.map((l) => l.platform)}
          demand={Object.fromEntries(
            (await prisma.preSave.groupBy({ by: ["listenOn"], where: { releaseId: release.id, listenOn: { not: null } }, _count: { _all: true } })).map((g) => [g.listenOn!, g._count._all]),
          )}
        />
      )}

      {tab === "variants" && <GuideSlot guide="tracking" />}
      {tab === "variants" && (
        <Card>
          <CardHeader><CardTitle>Link variants</CardTitle><CardDescription>One URL per placement, so every click and pre-save is attributed to its source.</CardDescription></CardHeader>
          <CardContent>
            <VariantManager releaseId={release.id} baseUrl={url} qrEnabled={plan.qr} variants={release.linkVariants.map((v) => ({ id: v.id, slug: v.slug, source: v.source, clicks: v.clicks }))} />
          </CardContent>
        </Card>
      )}

      {tab === "analytics" && (
        <div className="space-y-4">
          <GuideSlot guide="tracking" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <RangeTabs base={`/admin/releases/${release.id}?tab=analytics`} days={days} maxDays={plan.insightsDays} />
            {plan.csvExport && (
              <div className="flex gap-2">
                <Button asChild size="sm" variant="outline"><a href={`/api/admin/releases/${release.id}/export?type=clicks`}>Export clicks CSV</a></Button>
              </div>
            )}
          </div>
          <AnalyticsPanels perLink stats={await getStats([release.id], days, release.organization.timezone)} gate={isDownload ? await gateStatsFor(release.id, days) : null} />
          {/* The shareable report is built around pre-saves and store choice, none of which a gate has. */}
          {!isDownload && <ReportShare releaseId={release.id} url={reportLink} sharedButHidden={!!release.reportSharedAt && !reportLink} />}
        </div>
      )}

      {tab === "presaves" && Number.isFinite(plan.releaseEmails) && (async () => {
        const emailFans = await prisma.preSave.count({ where: { releaseId: release.id, email: { not: null }, emailConsent: true } });
        if (emailFans <= plan.releaseEmails * 0.8) return null;
        const over = Math.max(0, emailFans - plan.releaseEmails);
        return (
          <Card className="border-amber-500/40 bg-amber-500/10 p-4 text-sm">
            {over > 0
              ? <><strong>{over} fan{over === 1 ? "" : "s"} won&apos;t get the release-day email.</strong> {plan.name} emails the first {plan.releaseEmails} pre-savers per release. </>
              : <><strong>{emailFans} of {plan.releaseEmails} release-day emails used.</strong> Fans past {plan.releaseEmails} still pre-save, but won&apos;t be emailed on {plan.name}. </>}
            <Link className="underline" href="/admin/settings/billing">Upgrade before release day</Link> and everyone gets it.
          </Card>
        );
      })()}
      {tab === "presaves" && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Pre-saves</CardTitle>
              <CardDescription>{presaveCounts.map((c) => `${c._count._all} ${c.status.replace(/_/g, " ")}`).join(" · ") || "None yet"}</CardDescription>
            </div>
            {plan.csvExport ? (
              <Button asChild size="sm" variant="outline"><a href={`/api/admin/releases/${release.id}/export?type=presaves`}>Export emails CSV</a></Button>
            ) : (
              <Badge variant="secondary">CSV export on paid plans</Badge>
            )}
          </CardHeader>
          <CardContent className="px-2">
            <PresaveTable timeZone={release.organization.timezone} locationLabel={release.organization.locationLabel} rows={await prisma.preSave.findMany({ where: { releaseId: release.id }, orderBy: { createdAt: "desc" }, take: 500 })} />
          </CardContent>
        </Card>
      )}

      {tab === "promo" && (async () => {
        const tz = release.organization.timezone;
        const [doneRows, orgReleases, extras, artistLogin] = await Promise.all([
          prisma.promoTaskDone.findMany({ where: { releaseId: release.id }, select: { key: true } }),
          prisma.release.findMany({ where: { organizationId: user.organizationId }, select: { id: true } }),
          planExtras(release.id),
          artistLoginOf(release),
        ]);
        const best = await busiestHour(orgReleases.map((r) => r.id), tz);
        const doneKeys = new Set(doneRows.map((d) => d.key));
        const today = zonedDay(new Date(), tz);
        const items = promoStepsFor(release.organization.kind === "artist" ? "artist" : "label", release.kind).map((s) => {
          const d = stepDate(release.releaseDate, tz, s.day);
          const day = zonedDay(d, tz);
          return {
            key: s.key, day: s.day, title: s.title, body: s.body,
            href: s.href ?? (s.tab ? `/admin/releases/${release.id}?tab=${s.tab}` : null), external: !!s.href?.startsWith("http"),
            date: formatInTz(d, tz, { weekday: "short", day: "numeric", month: "short" }), overdue: day < today, today: day === today, done: doneKeys.has(s.key),
            assignee: extras.assigned.get(s.key) ?? null,
          };
        });
        const tp = teamPlanning(release.organization);
        return (
          <div className="space-y-4">
            {!isDownload && <GuideSlot guide={live ? "after-release" : "checklist"} />}
            <PromoPlan
              releaseId={release.id}
              items={items}
              tasks={extras.tasks.map((t) => ({ id: t.id, day: t.day, title: t.title, note: t.note, assignee: t.assignee, done: !!t.doneAt }))}
              team={{ label: release.organization.kind !== "artist", can: tp.can, artist: artistLogin ? "login" : null, releaseDay: zonedDay(release.releaseDate, tz), todayDay: today }}
              automatic={isDownload ? AUTOMATIC_DOWNLOAD : AUTOMATIC}
              bestTime={best ? `${best.label} (busiest day: ${best.topDay})` : null}
            />
          </div>
        );
      })()}

      {tab === "splits" && (async () => {
        const sheet = await sheetFor(release.id, user.organizationId);
        return (
          <SplitsEditor
            key={`${sheet?.id ?? "new"}-${sheet?.version ?? 0}-${sheet?.parties.map((pt) => `${pt.confirmedVersion}${pt.disputedVersion}${pt.sentVersion}`).join("") ?? ""}`}
            releaseId={release.id}
            exists={!!sheet}
            version={sheet?.version ?? null}
            canCreate={royaltiesAllowed(release.organization).can}
            initial={(sheet?.parties ?? []).map((pt) => ({ id: pt.id, name: pt.name, email: pt.email ?? "", role: pt.role as Role, share: bpsToPercent(pt.shareBps), state: partyState(pt, sheet!.version), note: pt.disputedVersion === sheet!.version ? pt.disputeNote : null }))}
          />
        );
      })()}

      {tab === "share" && (async () => {
        const count = await prisma.preSave.count({ where: { releaseId: release.id } });
        return (
          <ShareGraphics
            releaseId={release.id}
            live={live}
            presaves={count}
            milestones={MILESTONES.filter((m) => m <= count).slice(-3).reverse()}
            hasLyric={!!release.lyricLine?.trim()}
            settingsHref={`/admin/releases/${release.id}?tab=settings`}
            // Lets each graphic be cached permanently instead of for five minutes: the key changes
            // whenever anything that changes the picture does, today's date included.
            version={shareVersion({
              coverUrl: release.coverUrl,
              logoUrl: release.organization.logoUrl,
              lyricLine: release.lyricLine,
              accentColor: release.accentColor,
              orgAccentColor: release.organization.accentColor,
              title: release.title,
              artistName: release.artistName,
              slug: release.slug,
              labelName: release.organization.name,
              releaseDate: release.releaseDate,
              timezone: release.organization.timezone,
              showBranding: !plan.removeBranding,
            })}
          />
        );
      })()}

      {tab === "clip" && (
        <ClipForgeLazy
          releaseId={release.id}
          slug={release.slug}
          title={release.title}
          artistName={release.artistName}
          coverSrc={`/api/admin/releases/${release.id}/cover`}
          // Only when there is one: pointing at the proxy with no logo behind it just buys a 404.
          logoSrc={release.organization.logoUrl ? `/api/admin/releases/${release.id}/cover?part=logo` : null}
          accentColor={release.accentColor ?? release.organization.accentColor}
          link={url}
          live={live}
          removeBranding={plan.removeBranding}
          typeStyle={plan.pageLooks}
          releaseDay={formatInTz(release.releaseDate, release.organization.timezone, { weekday: "short", day: "numeric", month: "short" })}
          lyrics={lyricsOf(release.lyrics)}
          lyricsTrackMs={release.lyricsTrackMs}
          // The label's own release: the only place the lyrics can be changed.
          lyricsEditable={true}
        />
      )}

      {tab === "look" && (await (async () => {
        const org = release.organization;
        const accent = release.accentColor ?? org.accentColor;
        // The icon row as the public page would draw it, minus the counted redirect (a preview isn't a visit).
        const lookSocials = bioSocials(await socialSource(release, org.kind)).map((x) => ({ key: x.key, label: x.label, href: "#" }));
        const orgView = { name: org.name, metaPixelId: null, tiktokPixelId: null, ga4Id: null, logoUrl: org.logoUrl, publicGlow: org.publicGlow, glowColor: org.glowColor, timezone: org.timezone };
        let preview: LookPreview;
        if (isDownload) {
          const steps = await prisma.gateStep.findMany({ where: { releaseId: release.id }, orderBy: { position: "asc" } });
          preview = {
            kind: "download",
            data: { id: release.id, title: release.title, artistName: release.artistName, coverUrl: release.coverUrl, accentColor: accent, downloadNote: release.downloadNote, org: orgView },
            steps: steps.map((st) => ({ id: st.id, platform: st.platform, action: st.action, target: st.target, required: st.required, done: false, available: true })),
          };
        } else {
          preview = {
            kind: "release",
            live,
            data: {
              socials: [],
              id: release.id, title: release.title, artistName: release.artistName, coverUrl: release.coverUrl, accentColor: accent,
              releaseDate: release.releaseDate.toISOString(), spotifyArtistId: release.spotifyArtistId,
              links: release.links.filter((l) => l.visible).map((l) => ({ id: l.id, platform: l.platform, label: l.title, url: l.url, buttonText: l.buttonText, icon: l.icon, iconUrl: l.iconUrl })),
              org: orgView,
            },
          };
        }
        return (
          <ReleaseLookEditor
            releaseId={release.id}
            initial={{ theme: bioThemeOf(release.theme), font: bioFontOf(release.font), buttonColor: release.buttonColor ?? "", backgroundUrl: release.backgroundSourceUrl ?? release.backgroundUrl ?? "", backgroundBlur: blurOf(release.backgroundBlur), backgroundColor: release.backgroundColor ?? "", textColor: release.textColor ?? "", glowColor: release.glowColor ?? "", iconStyle: iconStyleOf(release.iconStyle), iconColor: release.iconColor ?? "" }}
            glowDefault={org.glowColor ?? accent ?? "#7c3aed"}
            socials={lookSocials}
            initialSocialsOn={release.socialIcons === "on"}
            accentPreview={accent ?? "#7c3aed"}
            sample={release.title}
            canEdit={plan.pageLooks}
            preview={preview}
            showBranding={!plan.removeBranding}
            initialMode={pageModeOf(release.pageMode)}
            upgradeLine={`Your own look — theme, font, button colour and background — is on the paid plans, from A$${planOf(org.kind === "artist" ? "artist" : "pro").price}/month. Free pages use the colour from your artwork with droplr's look.`}
          />
        );
      })())}

      {tab === "contest" && (await (async () => {
        const contest = await prisma.contest.findUnique({
          where: { releaseId: release.id },
          include: { _count: { select: { entries: true } } },
        });
        const tz = release.organization.timezone;
        // A sensible default nobody has to think about: four weeks out, 9pm local — late enough that
        // the last evening of work counts, and not a time anyone has to convert.
        const defaultClose = new Date(Date.now() + 28 * 86_400_000);
        defaultClose.setHours(21, 0, 0, 0);
        const entries = contest
          ? await prisma.contestEntry.findMany({
              where: { contestId: contest.id, organizationId: user.organizationId },
              orderBy: [{ status: "asc" }, { createdAt: "asc" }],
              take: 2000,
              // The hashed addresses behind each entry's votes, so voteConcentration() can say how
              // few networks a count came from. Hashes only — there is no raw address to leak.
              include: { votes: { select: { ipHash: true } } },
            })
          : [];
        if (!contest && !plan.contests) {
          return (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Remix contest</CardTitle>
                <CardDescription>
                  Take remixes back in as links — entrants paste a SoundCloud or Drive link, you get a list to listen
                  through and mark up, and once entries close the tracks go public on the release page with a vote
                  button. Entering is always free for the remixer.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-muted-foreground">
                  Running one needs a paid plan. {planOf("artist").name} is A${planOf("artist").price}/month.
                </p>
                <Button asChild><Link href="/admin/settings/billing">See the plans</Link></Button>
              </CardContent>
            </Card>
          );
        }
        return (
          <>
            <ContestSetup
              releaseId={release.id}
              exists={!!contest}
              entryCount={contest?._count.entries ?? 0}
              locationLabel={release.organization.locationLabel}
              initial={{
                headline: contest?.headline ?? `Remix contest: ${release.title}`,
                brief: contest?.brief ?? "",
                prize: contest?.prize ?? "",
                rulesUrl: contest?.rulesUrl ?? "",
                published: contest?.published ?? false,
                opensAtLocal: contest?.opensAt ? dateToZonedLocal(contest.opensAt, tz) : "",
                closesAtLocal: dateToZonedLocal(contest?.closesAt ?? defaultClose, tz),
                winnerAnnouncedAtLocal: contest?.winnerAnnouncedAt ? dateToZonedLocal(contest.winnerAnnouncedAt, tz) : "",
                maxPerEntrant: contest?.maxPerEntrant ?? 1,
              }}
            />
            {contest && (
              <ContestEntries
                releaseId={release.id}
                entries={entries.map((e) => ({
                  id: e.id, artistName: e.artistName, email: e.email, link: e.link, linkHost: e.linkHost,
                  note: e.note, labelNote: e.labelNote, status: e.status, linkCheck: e.linkCheck,
                  enteredAt: e.createdAt.toISOString(),
                  withdrawnAt: e.withdrawnAt ? e.withdrawnAt.toISOString() : null,
                  country: e.country,
                  votes: e.votes.length,
                  voteNote: voteConcentration(e.votes.map((v) => v.ipHash)).note,
                }))}
              />
            )}
          </>
        );
      })())}

      {tab === "settings" && settingsArtists && (await (async () => {
        // Siblings are needed for the checks only droplr can run: a UPC or ISRC already used on
        // another of this account's releases. Scoped to the org like everything else.
        const siblings = await prisma.release.findMany({
          where: { organizationId: user.organizationId, id: { not: release.id } },
          select: { id: true, title: true, upc: true, isrc: true },
        });
        return <MetadataFindings findings={checkMetadata(release, siblings)} />;
      })())}

      {tab === "settings" && !isDownload && release.organization.kind !== "artist" && hasBeta(release.organization, "agreements") && (await (async () => {
        const rows = (await prisma.agreementRelease.findMany({ where: { releaseId: release.id, agreement: { organizationId: user.organizationId } }, select: { agreement: { select: { id: true, title: true, kind: true, status: true, endsOn: true, noticeDays: true } } }, take: 50 })).map((r) => r.agreement);
        const can = contractsAllowed(release.organization).can;
        if (!rows.length && !can) return null;
        return <AgreementsCard rows={rows} today={zonedDay(new Date(), release.organization.timezone)} addHref={`/admin/agreements/new?release=${release.id}`} canAdd={can} empty="No agreement on record covers this release." />;
      })())}

      {tab === "settings" && release.exclusiveStore && (
        <ExclusivityFindings
          summary={exclusivitySummary(exclusivityWindowOf(release), new Date(), release.organization.timezone)}
          rulesKnown={rulesKnownFor(release.exclusiveStore)}
          findings={exclusivityFindings(
            exclusivityWindowOf(release),
            release.links.map((l) => ({ platform: l.platform, url: l.url, visible: l.visible })),
            new Date(),
            release.organization.timezone,
          )}
        />
      )}

      {tab === "settings" && settingsArtists && (
        <InterestToggle
          endpoint={`/api/admin/releases/${release.id}`}
          field="poolOptIn"
          initial={release.poolOptIn}
          title="I'd let labels hear this"
          description="We're looking at an opt-in pool where labels on droplr can hear unreleased tracks, with your pre-save numbers attached."
        />
      )}

      {tab === "settings" && settingsArtists && (
        <Card>
          <CardHeader><CardTitle>Release settings</CardTitle></CardHeader>
          <CardContent>
            <ReleaseSettingsForm
              releaseId={release.id}
              spotifyLinkUrl={release.kind === "download" ? "gate" : release.links.find((l) => l.platform === "spotify" && l.visible)?.url ?? null}
              locationLabel={release.organization.locationLabel}
              soloArtist={release.organization.kind === "artist"}
              artists={settingsArtists.map((a) => ({ id: a.id, name: a.name, hasLogin: !!a.userId }))}
              socialsFor={{
                // "" = no artist on the release: the same default lib/bio-socials-server picks.
                ...socialsFor(settingsArtists.filter((a) => a.status !== "alumni"), release.organization.kind),
                ...Object.fromEntries(settingsArtists.map((a) => [a.id, bioSocials(a.socialLinks)])),
              }}
              initial={{
                title: release.title, artistName: release.artistName, coverUrl: release.coverUrl, accentColor: release.accentColor ?? "", slug: release.slug,
                releaseDateLocal: dateToZonedLocal(release.releaseDate, release.organization.timezone), artistProfileId: release.artistProfileId ?? "", spotifyAlbumId: release.spotifyAlbumId ?? "",
                spotifyTrackId: release.spotifyTrackId ?? "", spotifyArtistId: release.spotifyArtistId ?? "", spotifyPlaylist: release.spotifyPlaylist ? `https://open.spotify.com/playlist/${release.spotifyPlaylist}` : "", upc: release.upc ?? "", isrc: release.isrc ?? "", autoReResolve: release.autoReResolve, isPublic: release.isPublic, rollout: release.rollout === "global" ? "global" : "local",
                exclusiveStore: release.exclusiveStore ?? "",
                exclusiveFromLocal: release.exclusiveFrom ? dateToZonedLocal(release.exclusiveFrom, release.organization.timezone).slice(0, 10) : "",
                exclusiveWeeks: release.exclusiveWeeks == null ? "" : String(release.exclusiveWeeks),
                exclusiveRulebook: release.exclusiveRulebook ?? "",
                lyricLine: release.lyricLine ?? "",
              }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
