/**
 * Pure checks on the admin navigation. No database, no server, no network.
 *
 * This suite exists because of a feature nobody could reach. Items marked `wide` are hidden from
 * the desktop nav below 1536px so the bar never wraps, on the stated grounds that they have
 * "another way in (Settings, or the address bar)". For Integrations that was false: the settings
 * jump list did not link it, and the installed app has no address bar. SoundCloud gates and the
 * Mailchimp sync were therefore unreachable in the UI on a 1440px laptop — which is most laptops,
 * including the one droplr is built on. It shipped, it was never noticed, and nothing failed.
 *
 * The hiding is gone: on a laptop every section is in the sidebar (no width rule can drop one),
 * and on a phone the tab bar plus More sheet show them all. These checks keep it that way:
 *   1. Every nav item points at a route that exists.
 *   2. The sidebar renders every item, with no width-based hiding.
 *   3. The settings jump list still links Integrations and Billing as a second way in.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) { passed++; return; }
  failed++;
  console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
}

const root = join(import.meta.dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

const layout = read("src/app/admin/layout.tsx");
const settings = read("src/app/admin/settings/page.tsx");

/** { href, label } for each entry in the nav array. */
const items = [...layout.matchAll(/\{\s*href:\s*"(\/[^"]*)"\s*,\s*label:\s*"([^"]+)"([^}]*)\}/g)]
  .map((m) => ({ href: m[1], label: m[2] }));

check("the nav array was found and parsed", items.length >= 8, `${items.length} items`);
check("every item has a label", items.every((i) => i.label.trim().length > 0));
check("hrefs are unique", new Set(items.map((i) => i.href)).size === items.length,
  items.map((i) => i.href).filter((h, n, a) => a.indexOf(h) !== n).join(", "));

/** An App Router path exists if some page.tsx sits at it. */
function routeExists(href: string) {
  const dir = join(root, "src/app", href.replace(/^\//, ""));
  // A route group — src/app/admin/(dashboard)/page.tsx — serves the parent path, so a missing
  // page.tsx directly in the folder is not proof the route is absent.
  if (existsSync(join(dir, "page.tsx")) || existsSync(`${dir}.tsx`)) return true;
  return readdirSync(dir, { withFileTypes: true })
    .some((e) => e.isDirectory() && e.name.startsWith("(") && existsSync(join(dir, e.name, "page.tsx")));
}
for (const i of items) check(`${i.href} is a real route`, routeExists(i.href));

// ---- nothing is hidden by width ------------------------------------------

const navLinks = read("src/components/admin/nav-links.tsx");
check("no nav item is marked wide any more", !/\bwide\s*:/.test(layout) && !/\bwide\s*:/.test(read("src/app/dashboard/layout.tsx")));
const sidebarFn = navLinks.slice(navLinks.indexOf("export function SidebarNav"), navLinks.indexOf("const ICONS"));
check("SidebarNav exists in nav-links.tsx", sidebarFn.length > 100);
check("the sidebar renders every item (grouped, no filter)", /grouped\(nav\)/.test(sidebarFn) && !/nav\.filter/.test(sidebarFn) && !/2xl:/.test(sidebarFn));
check("the shell shows the sidebar from lg and the tab bar below it",
  /SidebarNav nav=\{nav\}/.test(read("src/components/admin/app-shell.tsx")) && /lg:hidden/.test(navLinks.slice(navLinks.indexOf("export function MobileNav"))));
for (const href of ["/admin/settings/integrations", "/admin/settings/billing"]) {
  check(`the settings page still links ${href}`, settings.includes(`"${href}"`));
}

check("/platform is not advertised on the settings page", !settings.includes('"/platform"'));
check("/platform is only in the nav for a platform admin",
  /isPlatformAdminUser\(user\)\s*\?\s*\[\{\s*href:\s*"\/platform"/.test(layout));

const mobileFn = navLinks.slice(navLinks.indexOf("export function MobileNav"));
check("MobileNav exists in nav-links.tsx", mobileFn.length > 0);

// ---- the phone tab bar and More sheet ------------------------------------

// Every section must still be reachable on a phone: the four `tab` items on the bar, every other
// item in the More sheet under a labelled group. Checked for both shells.
const parse = (src: string) => [...src.matchAll(/\{\s*href:\s*"(\/[^"]*)"\s*,\s*label:\s*(?:"([^"]+)"|[^,]+)([^}]*)\}/g)]
  .map((m) => ({ href: m[1], tab: /tab:\s*true/.test(m[3]), group: /group:\s*"[^"]+"/.test(m[3]) }));
for (const [name, src] of [["admin", layout], ["dashboard", read("src/app/dashboard/layout.tsx")]] as const) {
  const all = parse(src);
  const tabs = all.filter((i) => i.tab);
  check(`${name}: exactly four tab-bar sections`, tabs.length === 4, `${tabs.length}: ${tabs.map((t) => t.href).join(", ")}`);
  const loose = all.filter((i) => !i.tab && !i.group);
  check(`${name}: every More-sheet section has a group`, loose.length === 0, loose.map((i) => i.href).join(", "));
}
check("the tab bar shows tab items and the More sheet gets all the rest",
  /nav\.filter\(\(n\) => n\.tab\)/.test(mobileFn) && /nav\.filter\(\(n\) => !tabs\.includes\(n\)\)/.test(mobileFn));
check("every tab-bar and More icon is mapped (no fallback icon in the shipped nav)",
  [...parse(layout), ...parse(read("src/app/dashboard/layout.tsx"))].every((i) => navLinks.includes(`"${i.href}":`)));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
