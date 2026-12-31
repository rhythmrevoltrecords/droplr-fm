import { ArtworkHero, ArtworkPageShell, GlassLink } from "@/components/public/artwork-shell";
import { themeFaceClass, bioFontClass } from "@/components/public/bio-fonts";
import { bioSkinClass, bioThemeHasGlow, bioThemeIsLight, type BioThemeId } from "@/lib/bio-themes";

/**
 * One look, small, wearing the artist's own cover and title. Built from the pieces the public pages
 * use, so a tile can't promise something the page doesn't do. Laid out at phone width and shrunk
 * with zoom, like PhonePreview. Inert: it is a picture of a page, and the button sits over it.
 */
const W = 390, SHOWN = 680, ZOOM = 0.38;

export function LookThumb({ theme, imageUrl, accent, title, subtitle, circle, action }: {
  theme: BioThemeId; imageUrl: string; accent: string; title: string; subtitle?: string; circle?: boolean; action: string;
}) {
  return (
    <div aria-hidden inert className="pointer-events-none flex justify-center overflow-hidden rounded-[8px]" style={{ height: SHOWN * ZOOM }}>
      <div className="shrink-0" style={{ width: W, height: SHOWN, zoom: ZOOM }}>
        <ArtworkPageShell
          preview
          imageUrl={imageUrl}
          accentColor={accent}
          theme={bioThemeIsLight(theme) ? "light" : "dark"}
          skin={`${bioSkinClass(theme)} ${bioFontClass("clean")} ${themeFaceClass(theme, "clean")}`}
          glow={bioThemeHasGlow(theme)}
          hero={<ArtworkHero imageUrl={imageUrl} accentColor={accent} alt="" priority={false} shape={circle ? "circle" : "square"} title={title} subtitle={subtitle} />}
        >
          <ul className="mt-6 space-y-2.5">
            {["spotify", "appleMusic", "soundcloud"].map((p) => <li key={p}><GlassLink href="#" track={false} platform={p} action={action} /></li>)}
          </ul>
        </ArtworkPageShell>
      </div>
    </div>
  );
}
