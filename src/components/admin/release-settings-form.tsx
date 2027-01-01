"use client";
import { Loader2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { contextState, parsePlaylistId } from "@/lib/spotify-context";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { RULEBOOKS, WEEKS_BY_RULEBOOK, isRulebook, rulesKnownFor } from "@/lib/exclusivity";
import { ASPECT_SQUARE, IMAGE_HINT, useImageUpload } from "./image-crop-dialog";
import type { ArtistOption } from "./release-create-form";
import type { BioSocial } from "@/lib/bio-socials";

type Initial = { title: string; artistName: string; coverUrl: string; accentColor: string; slug: string; releaseDateLocal: string; artistProfileId: string; spotifyAlbumId: string; spotifyTrackId: string; spotifyArtistId: string; spotifyPlaylist: string; upc: string; isrc: string; autoReResolve: boolean; isPublic: boolean; rollout: "local" | "global"; exclusiveStore: string; exclusiveFromLocal: string; exclusiveWeeks: string; exclusiveRulebook: string; lyricLine: string };

export function ReleaseSettingsForm({ releaseId, initial, artists, socialsFor, spotifyLinkUrl, locationLabel = "Brisbane", soloArtist = false }: {
  releaseId: string;
  /**
   * The release's Spotify button, if it has one, or "gate" for a download gate, which has no store
   * buttons and so no playlist option. Required: whether the option works depends on it.
   */
  spotifyLinkUrl: string | null | "gate";
  initial: Initial;
  artists: ArtistOption[];
  /** The icons each artist choice would show, keyed by profile id; "" is the release's default. Required so the hint can't silently go blank. */
  socialsFor: Record<string, BioSocial[]>;
  locationLabel?: string;
  soloArtist?: boolean;
}) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: keyof Initial, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  // Artwork changes after a release is made (a new cover from the designer, a distributor rejection), so
  // the uploader lives here too, not only on the create form. Nothing is live until Save.
  const [savedCover, setSavedCover] = useState(initial.coverUrl);
  const cover = useImageUpload({
    endpoint: "/api/admin/upload-cover",
    purpose: "cover",
    aspects: [ASPECT_SQUARE],
    maxEdge: 1600,
    title: "Crop cover",
    onUploaded: (img) => {
      setF((x) => ({ ...x, coverUrl: img.url, accentColor: img.accentColor ?? x.accentColor }));
      setMsg(null);
    },
  });

  async function save() {
    setBusy(true);
    // Only send the artist when it changed: a legacy release assigned to a login without a profile keeps its access.
    const { artistProfileId, ...rest } = f;
    const payload = {
      ...rest,
      accentColor: f.accentColor || null,
      // "" is lifetime, which is a real Beatport option, so it has to travel as null rather than
      // being dropped — dropping it would silently keep whatever window was there before.
      exclusiveWeeks: f.exclusiveStore ? (f.exclusiveWeeks ? Number(f.exclusiveWeeks) : null) : null,
      ...(artistProfileId !== initial.artistProfileId ? { artistProfileId: artistProfileId || null } : {}),
    };
    const res = await fetch(`/api/admin/releases/${releaseId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const j = await res.json();
    setBusy(false);
    setMsg(res.ok ? "Saved" : j.error);
    if (res.ok) {
      setSavedCover(f.coverUrl);
      router.refresh();
    }
  }
  async function del() {
    if (!confirm("Delete this release and all its analytics and pre-saves?")) return;
    await fetch(`/api/admin/releases/${releaseId}`, { method: "DELETE" });
    router.push("/admin");
  }

  const field = (k: keyof Initial, label: string, type = "text") => (
    <div className="space-y-2"><Label>{label}</Label><Input type={type} value={String(f[k])} onChange={(e) => set(k, e.target.value)} /></div>
  );
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("title", "Title")}
        {field("artistName", "Artist name")}
        {field("slug", "Page address")}
        {field("releaseDateLocal", `Release date & time (${locationLabel})`, "datetime-local")}
        <div className="space-y-2 sm:col-span-2">
          <Label>Worldwide release</Label>
          <Select value={f.rollout} onChange={(e) => set("rollout", e.target.value)}>
            <option value="local">At this time in each fan&apos;s country (like the stores: midnight Brisbane, then midnight London, midnight LA…)</option>
            <option value="global">At the same moment everywhere (surprise drop)</option>
          </Select>
          <p className="text-xs text-muted-foreground">Controls when the page switches to &quot;Out now&quot;, when Spotify pre-saves land and when release-day emails go out for each fan.</p>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Artwork</Label>
          <div className="flex items-start gap-4">
            {f.coverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.coverUrl} alt="" className="size-20 shrink-0 rounded-md border border-border object-cover" />
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input value={f.coverUrl} onChange={(e) => set("coverUrl", e.target.value)} placeholder="https://…" aria-label="Artwork address" />
                <Button type="button" variant="outline" className="shrink-0" onClick={cover.pick} disabled={cover.busy}>
                  {cover.uploading ? <Loader2 className="animate-spin" /> : <Upload />} {f.coverUrl ? "Replace artwork" : "Upload artwork"}
                </Button>
                {cover.ui}
              </div>
              <p className="text-xs text-muted-foreground">
                {f.coverUrl !== savedCover
                  ? "New artwork isn't live yet. Press Save to put it on your page, emails and share graphics."
                  : `${IMAGE_HINT} A new cover also updates the accent colour. This doesn't change it in stores: do that with your distributor.`}
              </p>
            </div>
          </div>
        </div>
        {field("accentColor", "Accent colour")}
        {field("spotifyAlbumId", "Spotify album ID")}
        {field("spotifyTrackId", "Spotify track ID")}
        {field("spotifyArtistId", "Spotify artist ID (follow)")}
        {spotifyLinkUrl !== "gate" && <div className="space-y-2 sm:col-span-2">
          <Label>Play it inside a playlist <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input value={f.spotifyPlaylist} onChange={(e) => set("spotifyPlaylist", e.target.value)} placeholder="https://open.spotify.com/playlist/…" />
          <p className="text-xs text-muted-foreground">
            {(() => {
              const state = contextState({ playlistId: parsePlaylistId(f.spotifyPlaylist), linkUrl: spotifyLinkUrl });
              if (f.spotifyPlaylist.trim() && !parsePlaylistId(f.spotifyPlaylist)) return "That isn't a Spotify playlist link. In Spotify: the playlist's ⋯ menu → Share → Copy link to playlist.";
              if (state === "on") return "On. The Spotify button opens this track inside the playlist, so when it ends Spotify carries on through your playlist. Whether it starts playing by itself is up to Spotify and the fan's device.";
              if (state === "no-button") return "Not working yet: this release has no Spotify button. Add one on the Links tab, as a link to the track.";
              if (state === "needs-track") return "Not working yet: the Spotify button links to the album, and a playlist needs one track to start from. On the Links tab, change the Spotify link to the track's link (in Spotify: the track's ⋯ menu → Share → Copy song link).";
              return "Paste one of your own playlists and the Spotify button opens this track inside it, so fans keep listening to your music when it ends.";
            })()}
          </p>
        </div>}
        {field("upc", "UPC (finds Apple Music, Deezer, Spotify, TIDAL)")}
        {field("isrc", "ISRC")}

        {/*
          Full width and its own row: it is a sentence, not an identifier, and it reads wrong in a
          120px box next to a UPC. Only ever typed here — droplr never looks a lyric up, which is
          what keeps it the artist's content rather than a licensing question.
        */}
        <div className="space-y-2 sm:col-span-2">
          <Label>Lyric line <span className="font-normal text-muted-foreground">— one line, for the lyric share graphic</span></Label>
          <Input value={f.lyricLine} maxLength={120} placeholder="Your strongest line" onChange={(e) => set("lyricLine", e.target.value)} />
          <p className="text-xs text-muted-foreground">{f.lyricLine.length}/120. Leave it empty and the lyric card isn&apos;t offered.</p>
        </div>

        {/*
          Exclusivity. Four fields rather than one because the rulebook is the load-bearing part:
          Beatport says streaming is fine, LabelWorx counts Apple Music, TIDAL and SoundCloud, and
          Symphonic lets radio edits stream. droplr can only give a useful answer if it knows whose
          rules to apply, so it asks instead of averaging them.
        */}
        <div className="space-y-2 sm:col-span-2">
          <Label>Store exclusive</Label>
          <Select value={f.exclusiveStore} onChange={(e) => set("exclusiveStore", e.target.value)}>
            <option value="">No exclusive</option>
            <option value="beatport">Beatport</option>
            <option value="traxsource">Traxsource</option>
          </Select>
          <p className="text-xs text-muted-foreground">
            droplr will warn you if a link on this release breaks the window — a Bandcamp button going live inside a
            Beatport exclusive costs you the premium price and the Hype chart.
          </p>
        </div>

        {f.exclusiveStore && (
          <>
            {rulesKnownFor(f.exclusiveStore) ? (<div className="space-y-2">
              <Label>Whose rules?</Label>
              <Select value={f.exclusiveRulebook} onChange={(e) => set("exclusiveRulebook", e.target.value)}>
                {RULEBOOKS.map((r) => <option key={r.key} value={r.key === "unknown" ? "" : r.key}>{r.label}</option>)}
              </Select>
              <p className="text-xs text-muted-foreground">
                {RULEBOOKS.find((r) => r.key === (isRulebook(f.exclusiveRulebook) ? f.exclusiveRulebook : "unknown"))?.note}
              </p>
            </div>) : (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              droplr only has published rules for Beatport exclusives. For this store it flags other download stores
              and custom links, and says it can&apos;t be sure. Ask your distributor what counts.
            </p>
            )}
            <div className="space-y-2">
              <Label>Window</Label>
              <Select value={f.exclusiveWeeks} onChange={(e) => set("exclusiveWeeks", e.target.value)}>
                {WEEKS_BY_RULEBOOK[rulesKnownFor(f.exclusiveStore) && isRulebook(f.exclusiveRulebook) ? f.exclusiveRulebook : "unknown"].map((w) => (
                  <option key={w} value={String(w)}>{w} weeks</option>
                ))}
                <option value="">Lifetime</option>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Window starts ({locationLabel})</Label>
              <Input type="date" value={f.exclusiveFromLocal} onChange={(e) => set("exclusiveFromLocal", e.target.value)} />
              <p className="text-xs text-muted-foreground">
                The store&apos;s own live date, which for an exclusive is earlier than the release date above.
                {rulesKnownFor(f.exclusiveStore) && " Beatport asks for at least 7 business days\u2019 notice before a window opens."}
              </p>
            </div>
          </>
        )}
        {!soloArtist && <div className="space-y-2">
          <Label>Roster artist</Label>
          <Select
            value={f.artistProfileId}
            onChange={(e) => {
              const id = e.target.value;
              // Picking a roster artist fills an empty artist name.
              setF((x) => ({ ...x, artistProfileId: id, artistName: x.artistName.trim() ? x.artistName : artists.find((a) => a.id === id)?.name ?? "" }));
            }}
          >
            <option value="">— Label only —</option>
            {artists.map((a) => <option key={a.id} value={a.id}>{a.name}{a.hasLogin ? " (has login)" : ""}</option>)}
          </Select>
        </div>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.autoReResolve} onChange={(e) => set("autoReResolve", e.target.checked)} className="h-4 w-4" /> Auto re-resolve links on release day</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isPublic} onChange={(e) => set("isPublic", e.target.checked)} className="h-4 w-4" /> Public</label>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Social icons under the artist name are on the Look tab.</p>
          <p className="text-xs text-muted-foreground">
            {(() => {
              const icons = socialsFor[f.artistProfileId] ?? socialsFor[""] ?? [];
              return icons.length > 0
                ? `${icons.map((x) => x.label).join(", ")}, from the artist's profile. Change a handle there and it changes on every page.`
                : "None yet: the artist's profile has no socials. Add them there and they show up here by themselves.";
            })()}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={busy}>{busy && <Loader2 className="animate-spin" />} Save</Button>
        {msg && <span className="text-sm text-muted-foreground">{msg}</span>}
        <Button variant="destructive" className="ml-auto" onClick={del}>Delete release</Button>
      </div>
    </div>
  );
}
