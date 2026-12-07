import { SITE_URL } from "@/lib/env";
import { GATE_PLATFORMS, SC_COMMENT_MAX, effectiveProof, fanRows, isGatePlatform, isSoundcloudSetUrl, soundcloudLabel, stepLabel, type Enforcement, type Proof } from "@/lib/gate-steps";
import { ArtworkHero, ArtworkPageShell, ShellFooter, type PublicTheme } from "./artwork-shell";
import type { PageLook } from "@/lib/page-look";
import { lookShell } from "./page-look-shell";
import { SocialIcons, type SocialIcon } from "./social-icons";
import { ContestEntry, type ContestView } from "./contest-entry";
import { GateRefresh } from "./gate-refresh";
import { PlatformIcon } from "./platform-icon";
import { TimezoneField } from "./timezone-field";

export type GateStepView = {
  id: string;
  platform: string;
  action: string;
  target: string | null;
  required: boolean;
  done: boolean;
  /** Only false when a SoundCloud step exists but no API key is connected — hide rather than break. */
  available: boolean;
};

export type GateViewData = {
  id: string;
  title: string;
  artistName: string;
  coverUrl: string;
  accentColor: string | null;
  downloadNote: string | null;
  org: { name: string; metaPixelId: string | null; tiktokPixelId: string | null; ga4Id: string | null; timezone?: string | null; publicGlow?: boolean; glowColor?: string | null };
  /** Theme, font, button colour and background from the Look tab. Absent or empty = the default look. */
  look?: Partial<PageLook> | null;
  /** The icon row under the artist line, when the gate has it switched on. Same component as the release page. */
  socials?: SocialIcon[];
};

const NOTICES: Record<string, { tone: "ok" | "warn"; text: string }> = {
  email: { tone: "ok", text: "Thanks — that's your email step done." },
  soundcloud: { tone: "ok", text: "Done on SoundCloud." },
  "soundcloud-cancelled": { tone: "warn", text: "You cancelled on SoundCloud, so that step isn't done yet." },
  "soundcloud-follow-capped": { tone: "warn", text: "Done on SoundCloud, except the follow: your account already follows as many people as SoundCloud allows. Unfollow someone on SoundCloud if you want to follow too." },
  "soundcloud-failed": { tone: "warn", text: "SoundCloud didn't complete that. Try again, or use another step if there is one." },
  "soundcloud-unavailable": { tone: "warn", text: "The SoundCloud step isn't available right now." },
  "soundcloud-comment-missing": { tone: "warn", text: "Type your comment in the SoundCloud step, then press Connect." },
  "soundcloud-comment-lost": { tone: "warn", text: "Your comment didn't make it back from SoundCloud, so nothing was posted. Try again in this browser, and finish on SoundCloud within 15 minutes." },
  "soundcloud-comment-closed": { tone: "warn", text: "Comments are switched off on that SoundCloud track right now, so this step can't be done." },
  error: { tone: "warn", text: "Something went wrong. Please try again." },
};

/**
 * A download gate: the actions first, the file second.
 *
 * Two things this page does that competing gates don't:
 *
 * 1. It says which steps are checked and which are taken on trust — a small line under the
 *    unverified ones. An artist's fans are being asked to do something in exchange for a file,
 *    and pretending a click was verified is the kind of small lie that costs a scene's trust.
 * 2. The download URL is nowhere in this HTML. The button points at the unlock route, which
 *    only discloses the destination once the steps are actually recorded server-side. Gates
 *    normally leak here: the real link sits in a hidden element and View Source skips the gate.
 */
export function GateView({
  release, steps, unlocked, query, showBranding, theme = "dark", demo, contest, enforcement = "enforced", preview = false, scContext = null, scCommentElsewhere = null,
}: {
  /** Set on a custom domain or subdomain: the comment step can only be done on droplr.fm, at this address. */
  scCommentElsewhere?: string | null;
  /**
   * Sealed by the server (lib/sc-comment packContext): this release, this visitor, this page's
   * address. Only a gate with a SoundCloud comment step needs it; it's opaque to the browser.
   */
  scContext?: string | null;
  /** Renders inside a fixed-size box: the Look tab's live preview. */
  preview?: boolean;
  release: GateViewData;
  steps: GateStepView[];
  unlocked: boolean;
  query: Record<string, string | undefined>;
  showBranding: boolean;
  theme?: PublicTheme;
  demo?: boolean;
  /**
   * Whether droplr can still perform a "performed" step right now. Passed in rather than read here
   * because it comes from a server-only env var, and because the demo page renders this component
   * with no server around it. Defaults to "enforced" so a caller that forgets it cannot silently
   * downgrade a real gate's honesty in the wrong direction.
   */
  enforcement?: Enforcement;
  /** A remix contest on this pack: the return leg of the stems this gate hands out. */
  contest?: ContestView | null;
}) {
  const accent = release.accentColor ?? "#8B5CF6";
  const notice = NOTICES[query.done ?? query.notice ?? ""];
  // One row per thing the fan does: SoundCloud's follow, like and repost are one connect.
  const shown = fanRows(steps.filter((s) => s.available), enforcement);
  // "the set" rather than "the track" when the like or repost is on a set, which is how packs go up.
  const scIsSet = steps.some((s) => s.platform === "soundcloud" && s.action !== "follow" && isSoundcloudSetUrl(s.target));
  const left = shown.filter((s) => s.required && !s.done).length;

  const look = lookShell(release.look, theme, release.org.publicGlow !== false, release.org.glowColor);
  return (
    <ArtworkPageShell
      {...look.shell}
      preview={preview}
      imageUrl={release.coverUrl}
      accentColor={release.accentColor}
      footer={<ShellFooter showBranding={showBranding} orgName={release.org.name} />}
      pixels={demo ? null : { meta: release.org.metaPixelId, tiktok: release.org.tiktokPixelId, ga4: release.org.ga4Id, contentName: `${release.artistName} - ${release.title}` }}
    >
      <ArtworkHero
        glow={release.org.publicGlow !== false}
        glowColor={look.glowColor}
        imageUrl={release.coverUrl}
        accentColor={release.accentColor}
        alt={`${release.title} artwork`}
        eyebrow="Free download"
        title={release.title}
        subtitle={release.artistName}
      >
        <SocialIcons icons={release.socials ?? []} className="mt-3" preview={preview} {...look.icons} />
      </ArtworkHero>

      {notice && (
        <div role="status" className={`mt-5 rounded-xl px-4 py-3 text-sm ${notice.tone === "ok" ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30" : "bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/30"}`}>
          {notice.text}
        </div>
      )}

      {release.downloadNote && <p className="mt-5 text-sm text-white/70">{release.downloadNote}</p>}

      {unlocked ? (
        <div className="mt-7 space-y-3">
          <a
            href={demo ? "#" : `/api/gate/unlock/${release.id}`}
            className="flex h-14 w-full items-center justify-center rounded-xl text-base font-semibold text-black transition motion-safe:active:scale-[0.97]"
            style={{ backgroundColor: "#fff" }}
          >
            Download now
          </a>
          <p className="text-center text-xs text-white/50">Thanks for doing the bit above — the link stays open on this device.</p>
        </div>
      ) : (
        <div className="mt-7 space-y-3">
          {!demo && <GateRefresh pending={left > 0} />}
          <p className="text-sm font-semibold">
            {left === 1 ? "One step and it's yours" : `${left} steps and it's yours`}
          </p>

          <ul className="space-y-2.5">
            {shown.map((s) => (
              <li key={s.id}>
                <GateStepRow step={s} release={release} accent={accent} demo={demo} query={query} enforcement={enforcement} scIsSet={scIsSet} scContext={scContext} scCommentElsewhere={scCommentElsewhere} />
              </li>
            ))}
          </ul>

          <button
            type="button"
            disabled
            aria-disabled
            className="flex h-14 w-full cursor-not-allowed items-center justify-center rounded-xl border border-white/15 bg-white/5 text-base font-semibold text-white/40"
          >
            Download
          </button>
        </div>
      )}

      {/* Below the gate, not above it: the stems have to be in someone's hands before an entry form
          means anything, and a contest at the top of the page reads as another hoop to jump. */}
      {contest && !demo && <ContestEntry contest={contest} orgName={release.org.name} accent={accent} />}
    </ArtworkPageShell>
  );
}

function ProofNote({ proof }: { proof: Proof }) {
  if (proof === "performed") return <span className="block text-[11px] text-emerald-300/80">Done for you, properly — not just a link</span>;
  if (proof === "given") return null;
  return <span className="block text-[11px] text-white/45">Opens the link. We can&apos;t check this one — we trust you.</span>;
}

function GateStepRow({
  step, release, accent, demo, query, enforcement, scIsSet = false, scContext = null, scCommentElsewhere = null,
}: {
  scCommentElsewhere?: string | null;
  step: GateStepView & { actions: string[] }; release: GateViewData; accent: string; demo?: boolean; query: Record<string, string | undefined>;
  enforcement: Enforcement;
  scIsSet?: boolean;
  scContext?: string | null;
}) {
  const label = step.platform === "soundcloud"
    ? soundcloudLabel(step.actions, release.artistName, scIsSet)
    : stepLabel(step.platform, step.action, release.artistName);
  // The proof this step can offer *now*, not the one its platform claims. When SoundCloud's
  // connection is paused the note under the step has to say "on trust" like any other visit,
  // because that is what it has become.
  const proof: Proof = effectiveProof(step.platform, enforcement);
  const performing = proof === "performed";

  if (step.done) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3.5 text-sm">
        <span aria-hidden className="text-emerald-300">✓</span>
        <span className="flex-1 text-white/80">{label}</span>
        <span className="text-xs font-semibold text-emerald-300">Done</span>
      </div>
    );
  }

  if (step.platform === "email") {
    return (
      <form method="post" action={demo ? undefined : "/api/gate/email"} className="glass space-y-3 rounded-2xl p-4">
        <input type="hidden" name="releaseId" value={release.id} />
        <TimezoneField />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        {query.utm_source && <input type="hidden" name="utm_source" value={query.utm_source} />}

        <label htmlFor="gate-email" className="block text-sm font-semibold">{label}</label>
        <input
          id="gate-email"
          name="email"
          type="email"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@email.com"
          className="h-12 w-full rounded-xl border border-white/15 bg-black/40 px-4 text-base placeholder:text-white/40 focus:outline-none focus:ring-2"
          style={{ ["--tw-ring-color" as string]: accent }}
        />
        <label className="flex items-start gap-2.5 text-xs leading-relaxed text-white/70">
          <input type="checkbox" name="consent" value="yes" required className="mt-0.5 h-4 w-4 accent-white" />
          <span>Send me the download and let {release.org.name} email me about new music. Unsubscribe anytime. <a href={`${SITE_URL}/legal/privacy`} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-2 hover:text-white">Privacy</a></span>
        </label>
        <button type="submit" className="h-12 w-full rounded-xl font-semibold text-black transition motion-safe:active:scale-[0.97]" style={{ backgroundColor: "#fff" }}>
          Continue
        </button>
      </form>
    );
  }

  // A comment step is a form, not a link: the fan's words go in a POST from droplr.fm's own page,
  // which is what ties them to this fan (lib/sc-comment). Anywhere else the step is a link to
  // the same gate on droplr.fm, and the fan finishes there.
  if (performing && step.platform === "soundcloud" && step.actions.includes("comment") && scCommentElsewhere && !demo) {
    return (
      <a href={scCommentElsewhere} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-sm transition hover:bg-white/[0.08]">
        <PlatformIcon platform={step.platform} />
        <span className="flex-1">
          <span className="block font-semibold">{label}</span>
          <span className="block text-[11px] text-white/50">Your SoundCloud comment is typed on droplr.fm, so no other page can put words under your name. You&apos;ll finish this gate there.</span>
        </span>
        <span className="text-xs font-semibold" style={{ color: accent }}>Continue</span>
      </a>
    );
  }
  if (performing && step.platform === "soundcloud" && step.actions.includes("comment")) {
    return (
      <form method="post" action={demo ? undefined : `${SITE_URL}/api/gate/soundcloud/login`} className="glass space-y-3 rounded-2xl p-4">
        <input type="hidden" name="step" value={step.id} />
        {scContext && <input type="hidden" name="ctx" value={scContext} />}
        <div className="flex items-center gap-3">
          <PlatformIcon platform={step.platform} />
          <span className="flex-1">
            <label htmlFor={`sc-comment-${step.id}`} className="block text-sm font-semibold">{label}</label>
            <ProofNote proof={proof} />
          </span>
        </div>
        <textarea
          id={`sc-comment-${step.id}`}
          name="comment"
          required
          rows={2}
          maxLength={SC_COMMENT_MAX}
          placeholder="Your comment, in your words"
          className="w-full resize-none rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base placeholder:text-white/40 focus:outline-none focus:ring-2"
          style={{ ["--tw-ring-color" as string]: accent }}
        />
        <p className="text-[11px] leading-relaxed text-white/50">Posted on SoundCloud from your account, in your words. droplr doesn&apos;t keep a copy.</p>
        <button type={demo ? "button" : "submit"} className="flex h-12 w-full items-center justify-center rounded-xl font-semibold text-black transition motion-safe:active:scale-[0.97]" style={{ backgroundColor: "#fff" }}>
          Connect SoundCloud
        </button>
      </form>
    );
  }

  const href =
    demo ? "#"
    : performing ? `/api/gate/soundcloud/login?step=${step.id}`
    : `/api/gate/visit/${step.id}`;
  // A performed step stays in the tab because droplr is about to act for them and bring them back.
  // A degraded one is an ordinary outbound visit, so it opens away like every other visit step.
  const external = !performing;

  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-sm transition hover:bg-white/[0.08]"
    >
      <PlatformIcon platform={step.platform} />
      <span className="flex-1">
        <span className="block font-semibold">{label}</span>
        <ProofNote proof={proof} />
      </span>
      <span className="text-xs font-semibold" style={{ color: accent }}>
        {performing ? "Connect" : "Open ↗"}
      </span>
    </a>
  );
}
