/** Shared pricing types. The old AudienceToggle / AudiencePricing / AudienceStory components that
 * lived here were replaced by components/marketing/pricing and showcase, and are gone. */
export type Audience = "artist" | "label";
export type PriceTier = { key: string; name: string; price: string; suffix: string; blurb: string; features: string[]; featured?: boolean; cta: { label: string; href: string }; yearly?: string | null; usd?: string | null; usdYearly?: string | null };
