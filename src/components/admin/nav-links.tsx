"use client";
import { AudioWaveform, BookOpen, CalendarDays, Coins, CreditCard, Disc3, Download, Ellipsis, FileSignature, FileText, Link2, type LucideIcon, Mail, Mic2, Plug, Settings, Shield, UserCog, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; /** data-tour hook for the first-login walkthrough. */ tour?: string; /**
   * Kept out of the desktop bar below 2xl so it never wraps. MobileNav ignores this and shows
   * every item.
   *
   * Only for items that genuinely have another way in. "The address bar" is not one: the
   * installed app has no address bar, which is the same reason /platform is in this nav at all.
   * Integrations sat here for weeks reachable by nothing at all on a 1440px laptop — the
   * settings jump list, which this comment claimed was the other way in, did not link it, so
   * SoundCloud and the Mailchimp sync were invisible to the person who built them. Anything
   * marked `wide` must be linked from the settings jump list; scripts/test-nav.ts enforces it.
   */ wide?: boolean;
  /** Phone tab bar: one of the four sections that sit on the bar. Everything else goes in More. */
  tab?: boolean;
  /** Phone More sheet: the small labelled group this section sits in. */
  group?: string };

/** The nav item for this page: the longest href the path starts with (so /admin/settings/billing is Billing, not Settings). */
function activeHref(nav: Item[], path: string) {
  return nav.filter((n) => path === n.href || path.startsWith(`${n.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

/** Scrolls the active item of a sideways scroller into view (mobile nav, release tabs). */
export function ScrollActiveIntoView({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>("[data-active='true']");
    const box = ref.current?.firstElementChild as HTMLElement | null;
    if (el && box && box.scrollWidth > box.clientWidth) box.scrollLeft = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
  });
  return <div ref={ref} className={className}>{children}</div>;
}

export function DesktopNav({ nav }: { nav: Item[] }) {
  const active = activeHref(nav, usePathname());
  return (
    <nav className="hidden items-center gap-0.5 text-[13px] lg:text-sm md:flex">
      {nav.map((n) => (
        <Link key={n.href} href={n.href} data-tour={n.tour} aria-current={active === n.href ? "page" : undefined} className={cn("rounded-md px-2.5 py-1.5 hover:bg-secondary hover:text-foreground", n.wide && "hidden 2xl:inline-flex", active === n.href ? "bg-secondary text-foreground" : "text-muted-foreground")}>{n.label}</Link>
      ))}
    </nav>
  );
}

/** Icons for the phone tab bar and More sheet, by href. Icons are components, which can't cross
 * from the server layouts into this client file, so the layouts pass hrefs and this maps them. */
const ICONS: Record<string, LucideIcon> = {
  "/admin": Disc3,
  "/dashboard": Disc3,
  "/admin/downloads": Download,
  "/admin/fans": Users,
  "/admin/news": Mail,
  "/admin/bio": Link2,
  "/admin/artists": Mic2,
  "/dashboard/profile": UserRound,
  "/admin/visualiser": AudioWaveform,
  "/dashboard/visualiser": AudioWaveform,
  "/admin/learn": BookOpen,
  "/dashboard/learn": BookOpen,
  "/admin/templates": FileText,
  "/dashboard/templates": FileText,
  "/admin/settings": Settings,
  "/platform": Shield,
  "/admin/calendar": CalendarDays,
  "/admin/agreements": FileSignature,
  "/admin/royalties": Coins,
  "/admin/settings/integrations": Plug,
  "/admin/settings/billing": CreditCard,
  "/dashboard/account": UserCog,
};
const iconFor = (href: string) => ICONS[href] ?? Settings;

/**
 * Phones: a bottom tab bar with the four sections used most, plus More. More opens a bottom sheet
 * with every other section as a grouped icon grid (hub and spoke, a few small labelled groups).
 * Every section in the nav is reachable here: the `tab` ones on the bar, the rest in the sheet.
 * The desktop bar above is untouched.
 */
export function MobileNav({ nav }: { nav: Item[] }) {
  const path = usePathname();
  const active = activeHref(nav, path);
  const tabs = nav.filter((n) => n.tab).slice(0, 4);
  const rest = nav.filter((n) => !tabs.includes(n));
  const [open, setOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const moreActive = rest.some((n) => n.href === active);
  // A section reached from the sheet closes it.
  useEffect(() => setOpen(false), [path]);
  return (
    <>
      <nav
        aria-label="Sections"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {tabs.map((n) => {
            const Icon = iconFor(n.href);
            const on = active === n.href;
            return (
              <li key={n.href}>
                <Link href={n.href} data-tour={n.tour ? `${n.tour}-m` : undefined} aria-current={on ? "page" : undefined} className={cn("flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", on ? "text-foreground" : "text-muted-foreground")}>
                  <Icon className="h-[22px] w-[22px]" strokeWidth={on ? 2.25 : 1.75} aria-hidden />
                  <span className="max-w-full truncate px-1">{n.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              ref={moreRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              // The walkthrough looks for a section's hook; the ones inside the sheet point here.
              data-tour={rest.filter((n) => n.tour).map((n) => `${n.tour}-m`).join(" ") || undefined}
              className={cn("flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium", moreActive || open ? "text-foreground" : "text-muted-foreground")}
            >
              <Ellipsis className="h-[22px] w-[22px]" strokeWidth={moreActive ? 2.25 : 1.75} aria-hidden />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>
      {open && <MoreSheet items={rest} active={active} onClose={() => setOpen(false)} returnFocus={moreRef} />}
    </>
  );
}

const DRAG_CLOSE_PX = 90;

function MoreSheet({ items, active, onClose, returnFocus }: { items: Item[]; active?: string; onClose: () => void; returnFocus: React.RefObject<HTMLButtonElement | null> }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ y: number; t: number } | null>(null);

  // Leaving plays the exit, then unmounts. Reduced motion zeroes the duration, so it's instant.
  const close = useCallback(() => setLeaving(true), []);
  const finish = useCallback(() => { if (leaving) onClose(); }, [leaving, onClose]);

  useEffect(() => {
    const ret = returnFocus.current;
    doneRef.current?.focus();
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      const f = panelRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (!f?.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); html.style.overflow = before; ret?.focus(); };
  }, [close, returnFocus]);

  // Drag the handle down to dismiss: past DRAG_CLOSE_PX, or a quick flick, closes; otherwise it settles back.
  const onDown = (e: React.PointerEvent) => { start.current = { y: e.clientY, t: performance.now() }; e.currentTarget.setPointerCapture(e.pointerId); setDrag(0); };
  const onMove = (e: React.PointerEvent) => { if (start.current) setDrag(Math.max(0, e.clientY - start.current.y)); };
  const onUp = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = Math.max(0, e.clientY - start.current.y);
    const v = dy / Math.max(1, performance.now() - start.current.t);
    start.current = null;
    setDrag(null);
    if (dy > DRAG_CLOSE_PX || v > 0.6) close();
  };

  const groups: [string, Item[]][] = [];
  for (const n of items) {
    const g = n.group ?? "More";
    const hit = groups.find(([k]) => k === g);
    if (hit) hit[1].push(n); else groups.push([g, [n]]);
  }

  return (
    <div className="no-print fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div aria-hidden className={cn("absolute inset-0 bg-black/55", leaving ? "scrim-out" : "scrim-in")} onClick={close} />
      <div
        ref={panelRef}
        onAnimationEnd={finish}
        style={drag ? { transform: `translateY(${drag}px)` } : undefined}
        className={cn(
          "absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl border-t bg-background pb-[env(safe-area-inset-bottom)] shadow-2xl [will-change:transform]",
          drag === null && "transition-transform duration-300 ease-out",
          leaving ? "sheet-out" : "sheet-in",
        )}
      >
        <div className="flex shrink-0 touch-none cursor-grab justify-center pb-1 pt-2.5" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} aria-hidden>
          <span className="h-1.5 w-10 rounded-full bg-muted-foreground/40" />
        </div>
        <div className="flex shrink-0 items-center justify-between px-5 pb-2">
          <h2 id={titleId} className="text-base font-semibold">More</h2>
          <button ref={doneRef} type="button" onClick={close} className="hit-44 relative rounded-full px-3 py-1.5 text-sm font-medium text-violet-400">Done</button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-3 pb-4">
          {groups.map(([g, list]) => (
            <section key={g} className="mt-5 first:mt-1" aria-label={g}>
              <h3 className="px-2 pb-1.5 text-xs font-medium text-muted-foreground">{g}</h3>
              <ul className="grid grid-cols-4 gap-1">
                {list.map((n) => {
                  const Icon = iconFor(n.href);
                  const on = active === n.href;
                  return (
                    <li key={n.href}>
                      <Link href={n.href} aria-current={on ? "page" : undefined} onClick={close} className="flex min-h-[76px] flex-col items-center justify-start gap-1.5 rounded-2xl px-1 pt-2 text-center text-[11px] leading-tight">
                        <span className={cn("grid h-12 w-12 place-items-center rounded-2xl", on ? "bg-violet-600 text-white" : "bg-secondary text-foreground")}>
                          <Icon className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden />
                        </span>
                        <span className={on ? "font-medium text-foreground" : "text-muted-foreground"}>{n.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
