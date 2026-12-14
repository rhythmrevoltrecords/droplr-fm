import { z } from "zod";

/**
 * Favourite MilkDrop presets, synced from the visualiser to the signed-in login. Pure: no database.
 *
 * Preset names are free text from the Butterchurn packs (about 400 of them, some long), so the only
 * rules are size rules: a cap on count and length keeps one account from storing junk without bound.
 * Names that aren't real presets are harmless (the app ignores them), so there's no allow-list to
 * keep in step with the vendor files.
 */
export const MAX_FAVS = 600;
export const MAX_NAME = 240;

export const favsSchema = z.object({
  favs: z.array(z.string()).max(MAX_FAVS * 2),
});

/** Trim, drop empties, over-long names and control characters, de-duplicate, keep order, cap the count. */
export function normaliseFavs(input: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    const s = String(raw).replace(/[\u0000-\u001f\u007f]/g, "").trim();
    if (!s || s.length > MAX_NAME || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
    if (out.length >= MAX_FAVS) break;
  }
  return out;
}
