import { hasBeta } from "@/lib/beta";
import { FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtistAvatar, ArtistLoginAccess, ArtistProfileEditor, DeleteArtistButton, type LoginState } from "@/components/admin/artist-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ARTIST_STATUS_LABELS, readSocialLinks } from "@/lib/artist-fields";
import { labelArtist } from "@/lib/artists";
import { requireUser } from "@/lib/auth";
import { CopyButton } from "@/components/admin/copy-button";
import { rosterBioPages } from "@/lib/bio-roster";
import { prisma } from "@/lib/db";
import { formatInTz, isReleased, zonedDay } from "@/lib/time";
import { AgreementsCard } from "@/components/admin/agreements-card";
import { contractsAllowed } from "@/lib/agreements-server";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "Artist" };

export default async function ArtistProfilePage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const [{ id }, searchParams] = await Promise.all([props.params, props.searchParams]);
  const user = await requireUser("label");
  const artist = await labelArtist(user, id);
  if (!artist) notFound();
  const tz = user.organization.timezone;

  const [login, invite, releases, linked, agreements] = await Promise.all([
    artist.userId ? prisma.user.findFirst({ where: { id: artist.userId, organizationId: user.organizationId }, select: { email: true } }) : null,
    prisma.invite.findFirst({ where: { artistProfileId: artist.id, organizationId: user.organizationId, acceptedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } }),
    prisma.release.findMany({ where: { artistProfileId: artist.id, organizationId: user.organizationId }, orderBy: { releaseDate: "desc" }, select: { id: true, title: true, coverUrl: true, releaseDate: true } }),
    // The linked account lives in another organisation, so this lookup is by id alone — the only
    // thing read is the email already on this roster row's invitation. Nothing else of theirs.
    artist.linkedUserId ? prisma.user.findUnique({ where: { id: artist.linkedUserId }, select: { email: true } }) : null,
    prisma.agreement.findMany({ where: { artistId: artist.id, organizationId: user.organizationId }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, kind: true, status: true, endsOn: true, noticeDays: true }, take: 50 }),
  ]);

  // Their own bio pages, if they have a linked account and have published any. Public pages only,
  // no numbers, no editing — see lib/bio-roster for the whole rule.
  const theirPages = (await rosterBioPages(user.organizationId)).filter((p) => p.artistName === artist.name);
  const state: LoginState =
    login ? { kind: "login", email: login.email }
    : linked ? { kind: "linked", email: linked.email }
    : invite ? { kind: "invited", email: invite.email, expires: formatInTz(invite.expiresAt, tz, { dateStyle: "medium" }) }
    : { kind: "none" };
  const isOwner = user.role === "owner";
  // An artist account has exactly one profile: its own. No roster, status, login invites or delete.
  const own = user.organization.kind === "artist";

  return (
    <div className="space-y-6">
      {/* The walkthrough's first step rings this. An artist account is redirected here from
          /admin/artists, where the same hook sits on the "add an artist" card, so one target name
          works for both kinds of account. It's the header rather than the whole editor because a
          spotlight taller than the window dims nothing and reads as a broken overlay. */}
      <div data-tour="profile-add" className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
        <ArtistAvatar name={artist.name} photoUrl={artist.photoUrl} accentColor={artist.accentColor} size={72} />
        <div className="min-w-0 flex-1">
          {own ? <p className="text-sm text-muted-foreground">Your profile</p> : <p className="text-sm text-muted-foreground"><Link href="/admin/artists" className="hover:underline">Roster</Link> / Artist</p>}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 truncate text-2xl font-semibold">{artist.name}</h1>
            {!own && <Badge variant={artist.status === "active" ? "success" : artist.status === "prospect" ? "warning" : "secondary"}>{ARTIST_STATUS_LABELS[artist.status as keyof typeof ARTIST_STATUS_LABELS] ?? artist.status}</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{[artist.genre, artist.location].filter(Boolean).join(" · ") || "Add a genre and location below."}</p>
        </div>
        <Button asChild variant="outline" className="shrink-0"><Link href={`/admin/artists/${artist.id}/epk`}><FileText /> Press kit</Link></Button>
      </div>

      {searchParams.created && !own && <Card className="border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">Artist added. Fill in their profile, then invite them to log in when you&apos;re ready.</Card>}

      <div className={own ? "grid gap-6" : "grid gap-6 lg:grid-cols-2"}>
        {!own && (
          <Card>
            <CardHeader><CardTitle>Login access</CardTitle></CardHeader>
            <CardContent><ArtistLoginAccess artistId={artist.id} state={state} isOwner={isOwner} defaultEmail={artist.email ?? ""} /></CardContent>
          </Card>
        )}
        {theirPages.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Their bio link</CardTitle>
              <CardDescription>Made by {artist.name} in their own account. You can open and share it; only they can edit it.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {theirPages.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-2">
                  <a href={p.url} target="_blank" rel="noreferrer" className="font-medium hover:underline">{p.title}</a>
                  <code className="min-w-0 max-w-full truncate rounded bg-secondary px-2 py-1 text-xs">{p.url}</code>
                  <CopyButton value={p.url} />
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Releases</CardTitle>
            <CardDescription>{releases.length ? `${releases.length} release${releases.length === 1 ? "" : "s"}.${own ? "" : " Assign more from a release's Settings tab."}` : own ? "None yet. Create one from Releases." : "None yet. Pick this artist when creating a release, or in a release's Settings tab."}</CardDescription>
          </CardHeader>
          {releases.length > 0 && (
            <CardContent className="max-h-72 space-y-1 overflow-y-auto">
              {releases.map((r) => (
                <Link key={r.id} href={`/admin/releases/${r.id}`} className="flex min-w-0 items-center gap-3 rounded-lg p-1.5 hover:bg-secondary/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.coverUrl} alt="" className="h-9 w-9 shrink-0 rounded-[6px] object-cover" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{r.title}</span>
                  <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{formatInTz(r.releaseDate, tz, { dateStyle: "medium" })}</span>
                  {isReleased(r.releaseDate) ? <Badge variant="success">Live</Badge> : <Badge variant="warning">Pre-save</Badge>}
                </Link>
              ))}
            </CardContent>
          )}
        </Card>
      </div>

      {user.organization.kind !== "artist" && hasBeta(user.organization, "agreements") && (agreements.length > 0 || contractsAllowed(user.organization).can) && (
        <AgreementsCard rows={agreements} today={zonedDay(new Date(), tz)} addHref={`/admin/agreements/new?artist=${artist.id}`} canAdd={contractsAllowed(user.organization).can} empty="None recorded for this artist." />
      )}

      <ArtistProfileEditor
        mode="label"
        own={own}
        artistId={artist.id}
        statsUpdated={artist.statsUpdatedAt ? timeAgo(artist.statsUpdatedAt) : null}
        initial={{
          name: artist.name,
          status: artist.status,
          genre: artist.genre ?? "",
          location: artist.location ?? "",
          bio: artist.bio ?? "",
          website: artist.website ?? "",
          socialLinks: readSocialLinks(artist.socialLinks),
          photoUrl: artist.photoUrl ?? "",
          accentColor: artist.accentColor ?? "",
          pressPhotoUrls: artist.pressPhotoUrls,
          email: artist.email ?? "",
          phone: artist.phone ?? "",
          spotifyArtistId: artist.spotifyArtistId ?? "",
          monthlyListeners: artist.monthlyListeners?.toString() ?? "",
          followers: artist.followers?.toString() ?? "",
          notes: artist.notes ?? "",
          signedAt: artist.signedAt ? artist.signedAt.toISOString().slice(0, 10) : "",
          labelBadge: artist.labelBadge,
        }}
      />

      {isOwner && !own && (
        <Card className="border-red-500/30">
          <CardHeader><CardTitle>Danger zone</CardTitle><CardDescription>Deletes the profile, photos list and notes. Releases stay and become unassigned.</CardDescription></CardHeader>
          <CardContent><DeleteArtistButton artistId={artist.id} name={artist.name} hasLogin={!!artist.userId} /></CardContent>
        </Card>
      )}
    </div>
  );
}
