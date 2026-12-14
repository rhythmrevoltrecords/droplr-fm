"use client";
import { AudioWaveform, BookOpen, CalendarDays, Coins, CreditCard, Disc3, Download, Ellipsis, FileSignature, FileText, Link2, type LucideIcon, Mail, Mic2, Plug, Settings, Shield, UserCog, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; /** data-tour hook for the first-login walkthrough. */ tour?: string;
  /** Phone tab bar: one of the four sections that sit on the bar. Everything else goes in More. */
  tab?: boolean;
  /** The small labelled group this section sits in: a heading in the sidebar and in the phone's More sheet. Tab sections have none and sit at the top. */
  group?: string };

/** Sections in display order, bucketed by `group` in order of first appearance; ungrouped (the tab sections) first. */
function grouped(items: Item[]): [string, Item[]][] {
  const out: [string, Item[]][] = [["", []]];
  for (const n of items) {
    const g = n.group ?? "";
    const hit = out.find(([k]) => k === g);
    if (hit) hit[1].push(n); else out.push([g, [n]]);
  }
  return out.filter(([, list]) => list.length);
}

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

/**
 * Laptop and desktop: every section in a left sidebar, in the same groups as the phone's More sheet.
 * Seventeen sections never fit one top bar (it wrapped "Fan emails" and "Log out" onto two lines),
 * so nothing is hidden by width any more: every section is always one click away.
 */
export function SidebarNav({ nav }: { nav: Item[] }) {
  const active = activeHref(nav, usePathname());
  return (
    <nav aria-label="Sections" className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4 text-sm">
      {grouped(nav).map(([g, list]) => (
        <section key={g || "main"} aria-label={g || undefined} className={g ? "mt-5" : "mt-1"}>
          {g && <h2 className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">{g}</h2>}
          <ul className="space-y-0.5">
            {list.map((n) => {
              const Icon = iconFor(n.href);
              const on = active === n.href;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    data-tour={n.tour}
                    data-active={on}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "group flex h-9 items-center gap-3 rounded-lg px-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500",
                      on ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                    )}
                  >
                    <Icon className={cn("h-[18px] w-[18px] shrink-0", on ? "text-violet-400" : "text-muted-foreground group-hover:text-foreground")} strokeWidth={on ? 2.25 : 1.75} aria-hidden />
                    <span className="truncate">{n.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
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
 * Tablets get this too; the sidebar starts at lg.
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
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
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

  const groups = grouped(items).map(([g, list]) => [g || "More", list] as [string, Item[]]);

  return (
    <div className="no-print fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-labelledby={titleId}>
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
                      <Link href={n.href} aria-current={on ? "page" : undefined} onClick={close} className="flex min-h-[76px] flex-col items-center justify-start gap-1.5 px-1 pt-2 text-center text-[11px] leading-tight">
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
