import { PLAN_LIMITS, PLAN_ORDER, type PlanKey } from "./plans";
import { usdFromAud } from "./fx";

/** Marketing strings derived from PLAN_LIMITS, so the homepage and /pricing never drift from what billing enforces. */

export const planPrice = (k: PlanKey) => (PLAN_LIMITS[k].price === null ? "Custom" : `A$${PLAN_LIMITS[k].price}`);
/** Indicative USD beside the AUD price. Billing is always AUD — see src/lib/fx.ts. */
export const planPriceUsd = (k: PlanKey) => usdFromAud(PLAN_LIMITS[k].price);
/** "/mo" suffix only for plans with a listed price. */
export const priceSuffix = (k: PlanKey) => (PLAN_LIMITS[k].price === null ? "" : "/mo");

const compact = (n: number) => (n >= 1000 && n % 1000 === 0 ? `${n / 1000}k` : n.toLocaleString("en-AU"));

/**
 * "a year" read as "per calendar year" to an AI summarising the pricing page, which is a fair
 * misreading of the words and wrong about the mechanism: the window is a rolling 365 days
 * (`releaseWindowStart`), so slots come back one at a time on their anniversary rather than all at
 * once on 1 January. Say the mechanism, since that is what someone plans their year around.
 */
export function releasesLine(k: PlanKey) {
  const n = PLAN_LIMITS[k].releases;
  return n === Infinity ? "Unlimited releases" : `${n} new release${n === 1 ? "" : "s"} in any 12 months`;
}

/**
 * Download gates count on their own allowance (lib/downloads), on the same rolling window as
 * releases. The pricing table never said so until 27 Oct 2026, so a buyer couldn't see the one
 * number that decides whether Free is enough for a remix pack.
 */
export function downloadsLine(k: PlanKey) {
  const n = PLAN_LIMITS[k].downloads;
  return n === Infinity ? "Unlimited download gates" : `${n} download gate${n === 1 ? "" : "s"} in any 12 months`;
}

export function artistsLine(k: PlanKey) {
  const n = PLAN_LIMITS[k].artists;
  return n === Infinity ? "Unlimited artists" : n === 1 ? "1 artist" : `Up to ${n} artists`;
}

export function clicksLine(k: PlanKey) {
  const n = PLAN_LIMITS[k].clicksPerMonth;
  return n === Infinity ? "Uncapped clicks" : `${compact(n)} clicks / month`;
}

export const PLAN_KEYS = PLAN_ORDER;

export function insightsLine(k: PlanKey) {
  const n = PLAN_LIMITS[k].insightsDays;
  return n === Infinity ? "Full analytics history" : `${n}-day analytics history`;
}

export function emailsLine(k: PlanKey) {
  const n = PLAN_LIMITS[k].releaseEmails;
  return n === Infinity ? "Release-day email to every pre-saver" : `Release-day email to the first ${n} pre-savers per release`;
}

export const yearlyPrice = (k: PlanKey) => (PLAN_LIMITS[k].yearly === null ? null : `A$${PLAN_LIMITS[k].yearly}`);
export const yearlyPriceUsd = (k: PlanKey) => usdFromAud(PLAN_LIMITS[k].yearly);

// Every paid plan unlocks the visualiser fully (the founder's call), so Artist and Pro both list it;
// Artist Pro and Label inherit it through "Everything in …".
const VIS_LINE = "Revolt Visualiser: exports up to 4K, no mark";

/** Feature bullets per plan, shared by /pricing and Settings → Billing. (The homepage cards build their own short bullets in app/page.tsx.) */
export function planFeatures(k: PlanKey): string[] {
  // Bio pages are ungated, so the bullet belongs in `common` - and separately in the `pro` case,
  // which lists its own bullets instead of spreading this one.
  // Release clips are on every plan too (the founder's call), so they sit here rather than on Free alone.
  const common = ["Email pre-saves in each fan's timezone", "Promo plan + share graphics", "Bio link page with its own visitor stats, fan email box and self-updating release", "Release clips for Reels and TikTok"];
  switch (k) {
    case "free":
      // Not "yourname.droplr.fm": *.droplr.fm has no DNS under it, so that link 404s. The path form
      // is what actually resolves, and it's the one printed on every Free release page.
      // The artist count goes first: Free is one artist for labels too, and a label reading the
      // card has to see that before it reads anything else.
      return [artistsLine(k), releasesLine(k), downloadsLine(k), clicksLine(k), emailsLine(k), ...common, insightsLine(k), "Fan list (view only)", "droplr.fm/yourname links", "Revolt Visualiser: 720p exports with a small droplr.fm mark"];
    case "artist":
      return [releasesLine(k), downloadsLine(k), clicksLine(k), emailsLine(k), ...common, insightsLine(k), "Fan list with news opt-ins + CSV export", "News emails to opted-in fans (tours, merch, anything)", "Remix contests with a public vote", "Your own page look: theme, font, colours, background", "Type clips: your words, cut on the beat", "Meta, TikTok and GA4 pixels", "QR codes for flyers and merch", "Sync fans to your Mailchimp audience", VIS_LINE];
    case "artist_pro":
      return ["Everything in Artist", releasesLine(k), clicksLine(k), insightsLine(k), "Custom domain (music.yourname.com)", "No droplr.fm branding on pages and graphics", "Spotify library pre-save for your VIPs (your own Spotify app)"];
    case "pro":
      // Artist Pro and Label inherit via "Everything in …"; Pro lists its own, so contests go here too.
      return [releasesLine(k), downloadsLine(k), clicksLine(k), artistsLine(k), emailsLine(k), "Artist logins + roster profiles", "Release plans with tasks for the label or the artist, emailed on the day", "Bio link page with its own visitor stats, fan email box and self-updating release", "Release clips for Reels and TikTok", "Custom domain, connected for you", "Spotify library pre-save for your VIPs (your own Spotify app)", "News emails to opted-in fans (tours, merch, anything)", "Remix contests with a public vote", "Your own page look: theme, font, colours, background", "Type clips: your words, cut on the beat", "Pixels, CSV export, QR codes", "Sync fans to your Mailchimp audience", VIS_LINE, "Remove droplr.fm branding", insightsLine(k)];
    case "label":
      return ["Everything in Pro", clicksLine(k), artistsLine(k), "Team roles (admins)", "Analytics across the whole roster"];
    case "enterprise":
      return ["Everything in Label", clicksLine(k), "Priority support and onboarding", "SSO (coming soon)"];
  }
}

export const PLAN_BLURB: Record<PlanKey, string> = {
  free: "Try it on your next few releases.",
  artist: "For an artist releasing through the year.",
  artist_pro: "For an artist building a brand of their own.",
  pro: "For a label putting out music every month.",
  label: "For a roster with a team behind it.",
  enterprise: "Distributors and big catalogues.",
};

/**
 * Which complimentary-plan notice this account should see right now, if any.
 *
 *  - granted: a comp is running and this grant hasn't been acknowledged (compSetAt newer than compNoticeAt).
 *  - ended:   a comp had an end date, that date has passed, and the ending hasn't been acknowledged.
 *
 * Both are stamped with the value they were about, so a later comp raises its own notice.
 */
export function compNoticeFor(
  org: { compPlan: string | null; compSetAt: Date | null; compUntil: Date | null; compNoticeAt: Date | null; compEndedNoticeAt: Date | null },
  now = new Date(),
): "granted" | "ended" | null {
  if (!org.compPlan || !org.compSetAt) return null;
  const lapsed = !!org.compUntil && org.compUntil.getTime() <= now.getTime();
  if (lapsed) {
    const told = org.compEndedNoticeAt?.getTime() ?? 0;
    return told >= org.compUntil!.getTime() ? null : "ended";
  }
  const told = org.compNoticeAt?.getTime() ?? 0;
  return told >= org.compSetAt.getTime() ? null : "granted";
}
