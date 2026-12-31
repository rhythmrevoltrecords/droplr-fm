import Image from "next/image";
import { SITE_URL } from "@/lib/env";
import { platformMeta } from "@/lib/platforms";
import { posterFill, readableTextOn } from "@/lib/bio-themes";
import { fanPalette, fanTones, titleSize } from "@/lib/fan-palette";
import { BLUR_PREVIEW_PX } from "@/lib/page-look";
import { cn } from "@/lib/utils";
import { Pixels } from "./pixels";
import { PlatformIcon } from "./platform-icon";

/**
 * The artwork-driven page system shared by every public droplr.fm page
 * (pre-save, smart link, bio link, and the coming-soon previews).
 *
 * accentColor is extracted from the artwork with sharp at upload/resolve time (src/lib/color.ts) and
 * stored on the record. lib/fan-palette turns that one colour into the whole page: the ground, three
 * pools of light over it and the main button. The styles live under .fan in globals.css.
 */
export const DEFAULT_ACCENT = "#8B5CF6";

export type PublicTheme = "dark" | "light" | "system";

// Public pages no longer follow the account's dashboard theme. Release and download pages set their
// own mode (Release.pageMode, lib/page-look pageModeOf); bio pages pick their own look.

export type ShellPixels = { meta: string | null; tiktok: string | null; ga4: string | null; contentName: string };

export function ArtworkPageShell({
  accentColor,
  imageUrl,
  children,
  footer,
  pixels,
  preview = false,
  theme = "dark",
  skin,
  glow = true,
  background,
  glowColor,
  buttonColor,
  textColor,
  hero,
}: {
  /**
   * The artwork and title. On a wide screen they get their own column that stays put while the rest
   * scrolls; on a phone they simply come first.
   */
  hero?: React.ReactNode;
  /** The artwork. Only the looks that build the page out of it (Big cover, Street) paint it here. */
  imageUrl: string;
  accentColor: string | null | undefined;
  children: React.ReactNode;
  footer?: React.ReactNode;
  pixels?: ShellPixels | null;
  /** Renders inside a fixed-size box (admin previews) instead of the full viewport. */
  preview?: boolean;
  /** "dark" (default) is the signature look. light/system only when the label opts in for public pages. */
  theme?: PublicTheme;
  /** Extra classes for a per-page look (bio themes + font). Styling only: no layout changes. */
  skin?: string;
  /** Mono drops the accent wash. Nothing else turns the glow off, so it defaults to on. */
  glow?: boolean;
  /**
   * Whole-page background chosen by the page's owner. The image wins when both are set.
   *
   * Painted UNDER the accent wash and always under a scrim, so there is no upload that can make
   * the links unreadable — the one failure mode a free-form background has. Never blurred live: a
   * full-screen blur was measured as the main LCP cost on these pages and removed once already. A
   * blurred background is a blurred image (lib/background-blur); `blur` here is the editor preview's.
   */
  background?: { url?: string | null; color?: string | null; blur?: "none" | "soft" | "strong" } | null;
  /** Overrides the accent used for the wash. From the account, like the halo. */
  glowColor?: string | null;
  /**
   * Link button colour for this page. What it does depends on the theme — a glass theme tints
   * its glass, Poster fills solid — so the shell only publishes the values and the skin CSS
   * decides. Poster's fill is corrected for contrast before it gets here.
   */
  buttonColor?: string | null;
  /**
   * The page's text colour, when the owner picked one. Published as --page-ink with a `page-ink`
   * class; globals.css applies it to the text and leaves Poster's buttons on their own contrast ink.
   */
  textColor?: string | null;
}) {
  const accent = accentColor || DEFAULT_ACCENT;
  const themed = theme === "light" || theme === "system";
  const bg = !!(background?.url || background?.color);
  const wash = glowColor || accent;
  const dark = fanPalette(wash, "dark", buttonColor);
  const light = fanPalette(wash, "light", buttonColor);
  const { tones, loud } = fanTones(wash);
  const ground = posterFill(loud);
  // Poster fills its buttons solid, so the chosen colour is darkened or lightened until small
  // text clears 4.5:1 on it — the same correction the accent already gets. The glass themes use
  // the raw colour at low alpha, where the page behind it dominates the contrast.
  const fill = buttonColor ? posterFill(buttonColor) : null;
  return (
    <main
      className={cn("fan relative overflow-clip bg-black text-white", preview ? "h-full w-full" : "fan-live min-h-dvh", !glow && "fan-flat", bg && "fan-has-bg", themed && `shell-theme-${theme}`, skin, textColor && "page-ink")}
      style={{
        ["--shell-accent" as string]: accent,
        ...Object.fromEntries([...dark.sky.map((c, i) => [`--d${i}`, c]), ...light.sky.map((c, i) => [`--l${i}`, c])]),
        ["--d-cta" as string]: dark.cta,
        ["--d-cta-ink" as string]: dark.ctaInk,
        ["--l-cta" as string]: light.cta,
        ...Object.fromEntries(tones.map((c, i) => [`--t${i}`, c])),
        ["--loud" as string]: ground,
        ["--loud-ink" as string]: readableTextOn(ground),
        ["--cover" as string]: `url(${JSON.stringify(imageUrl)})`,
        ...(fill ? { ["--picked" as string]: fill, ["--picked-ink" as string]: readableTextOn(fill) } : {}),
        ["--shell-ink" as string]: readableTextOn(fill ?? posterFill(accent)),
        ["--shell-fill" as string]: fill ?? posterFill(accent),
        // Only set when the page chose a colour, so `var(--bubble, …)` falls back to each
        // theme's own treatment rather than every page suddenly having a tint.
        ...(buttonColor ? { ["--bubble" as string]: buttonColor } : {}),
        ...(textColor ? { ["--page-ink" as string]: textColor } : {}),
      }}
    >
      {/* Gradients only, no blurred copy of the artwork: a full-screen blur was the main LCP cost.
          The layer sticks to the screen while the page scrolls, so the light moves through the glass. */}
      <div aria-hidden className="absolute inset-0"><div className="fan-sky" /></div>
      {bg && (
        <div aria-hidden className="absolute inset-0">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={background?.url
              ? {
                  backgroundImage: `url(${JSON.stringify(background.url)})`,
                  // Editor preview only. A live page is handed an image with the blur already baked in
                  // (lib/background-blur), because a full-screen CSS blur was the main LCP cost once.
                  ...(preview && background.blur && background.blur !== "none"
                    ? { filter: `blur(${BLUR_PREVIEW_PX[background.blur]}px)`, transform: "scale(1.08)" }
                    : {}),
                }
              : { backgroundColor: background?.color ?? undefined }}
          />
          {/* The guarantee. Strength is per theme (see .bio-bg-scrim in globals.css), and it sits
              above the image so nothing an artist uploads can take the text with it. */}
          <div className="bio-bg-scrim absolute inset-0" />
        </div>
      )}
      {/* A background replaces the sky, so the page's colour comes back as a light wash over it. */}
      {bg && glow && <div aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(120% 70% at 50% 0%, ${wash}40 0%, transparent 60%)` }} />}
      <div className="grain absolute inset-0" aria-hidden />

      <div className={cn("fan-page relative mx-auto flex w-full max-w-md flex-col px-5 pb-10 pt-[max(2.5rem,env(safe-area-inset-top))]", !!hero && "fan-split", preview ? "h-full" : "min-h-dvh")}>
        {hero && <header className="fan-hero">{hero}</header>}
        {hero ? <div className="fan-body">{children}</div> : children}
        {footer !== undefined && <div className="mt-auto pt-12 text-center text-xs text-white/85">{footer}</div>}
      </div>

      {pixels && !preview && <Pixels meta={pixels.meta} tiktok={pixels.tiktok} ga4={pixels.ga4} contentName={pixels.contentName} />}
    </main>
  );
}

/** Artwork + title block. Square for releases, circle for bio/artist pages. */
export function ArtworkHero({
  imageUrl,
  accentColor,
  alt,
  shape = "square",
  compact = false,
  priority = !compact,
  eyebrow,
  title,
  subtitle,
  glowColor,
  glow = true,
  children,
}: {
  imageUrl: string;
  accentColor: string | null | undefined;
  /** Overrides the colour of the halo. Null/undefined keeps the one extracted from the image. */
  glowColor?: string | null;
  /** False removes the halo. The account-level switch, not a theme decision. */
  glow?: boolean;
  alt: string;
  shape?: "square" | "circle";
  /** Smaller artwork, used only by the admin mini-previews. */
  compact?: boolean;
  /** The cover is the LCP element on public pages: fetch it first. Off for admin mini-previews. */
  priority?: boolean;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const accent = accentColor || DEFAULT_ACCENT;
  // The halo behind the artwork or avatar. glowColor overrides the colour pulled from the image;
  // glow={false} removes it entirely. Both come from the account (Organization.publicGlow /
  // glowColor), so a release page and a bio page never disagree about the look.
  const halo = glowColor || accent;
  const size = typeof title === "string" ? titleSize(title) : 2.25;
  const photo = (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={imageUrl}
      alt={alt}
      fetchPriority={priority ? "high" : undefined}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("aspect-square w-full object-cover", shape === "circle" ? "rounded-full" : "fan-cover-img", compact && shape !== "circle" && "aspect-[4/3] object-top")}
      style={glow ? { ["--halo" as string]: `0 30px 80px -20px ${halo}99` } : undefined}
    />
  );
  if (shape === "circle") {
    return (
      <>
        <div className={cn("fan-avatar mx-auto w-full", compact ? "max-w-[128px]" : "max-w-[156px]")}>{photo}</div>
        <div className="mt-6 text-center">
          {eyebrow && <p className="fan-pill glass mb-3">{eyebrow}</p>}
          <h1 className="fan-title text-balance" style={{ ["--title" as string]: `${Math.min(size, 2.7)}rem` }}>{title}</h1>
          {subtitle && <p className="mt-2 text-lg text-white/80">{subtitle}</p>}
          {children}
        </div>
      </>
    );
  }
  return (
    <>
      <div className="fan-cover">{photo}</div>
      <div className="fan-words">
        <h1 className="fan-title text-balance" style={{ ["--title" as string]: `${compact ? Math.min(size, 2.4) : size}rem` }}>{title}</h1>
        {subtitle && <p className="mt-2 text-xl text-white/85">{subtitle}</p>}
        {eyebrow && <p className="fan-pill glass mt-4">{eyebrow}</p>}
        {children}
      </div>
    </>
  );
}

/** Glassmorphism link card — the same button used on smart links and pre-save pages. */
export function GlassLink({
  href,
  platform,
  label,
  action,
  icon,
  iconUrl,
  track = true,
  kind,
}: {
  href: string;
  platform: string;
  label?: string | null;
  /** Custom button text; falls back to the platform default (Play / Buy / …). */
  action?: string | null;
  /** Monogram override for the icon tile. */
  icon?: string | null;
  /** Uploaded square image, for a link with no platform mark of its own. */
  iconUrl?: string | null;
  track?: boolean;
  kind?: "presave";
}) {
  const m = platformMeta(platform);
  return (
    <a
      href={href}
      data-track={track ? platform : undefined}
      data-kind={kind}
      className="glass group flex items-center gap-3 rounded-full p-2 transition motion-safe:active:scale-[0.97]"
    >
      <PlatformIcon platform={platform} icon={icon} iconUrl={iconUrl} />
      <span className="min-w-0 flex-1 truncate text-[17px] font-medium">{label || m.name}</span>
      <span className="fan-chip mr-1">{action || m.action}</span>
    </a>
  );
}

export function ShellFooter({ showBranding, orgName }: { showBranding: boolean; orgName: string }) {
  return (
    <div className="space-y-2">
      {showBranding ? (
        <a href="https://droplr.fm/?utm_source=powered_by&utm_medium=fan_page" className="inline-flex items-center gap-1.5 hover:text-white">
          <Image src="/logo/icon.png" alt="" width={16} height={16} className="shell-logo h-4 w-4 opacity-60 brightness-0 invert" />
          Powered by droplr.fm
        </a>
      ) : (
        <span>{orgName}</span>
      )}
      {/* Fan-facing notices. Absolute URLs: these pages also render on labels' custom domains. White-label pages keep them too. */}
      <nav aria-label="Legal" className="flex justify-center gap-3 text-[11px] text-white/85">
        <a href={`${SITE_URL}/legal/privacy`} className="hover:text-white">Privacy</a>
        <a href={`${SITE_URL}/legal/cookies`} className="hover:text-white">Cookies</a>
        <a href={`${SITE_URL}/legal/copyright#report`} className="hover:text-white">Report</a>
      </nav>
    </div>
  );
}
