/**
 * Revolt Visualiser plan rules. Pure: no database, no server.
 * The visualiser itself is a static app in public/visualiser; droplr only tells it whether the
 * signed-in account's plan unlocks it, from PLAN_LIMITS.visualiser.
 */
import { PLAN_LIMITS, type PlanKey } from "../src/lib/plans";
import { planFeatures } from "../src/lib/plan-copy";
import { ROADMAP } from "../src/lib/roadmap";
import { readFileSync } from "node:fs";
import { RESERVED_SLUGS } from "../src/lib/utils";
import { normaliseFavs, MAX_FAVS, MAX_NAME } from "../src/lib/visualiser-favs";
import { crossOriginWrite } from "../src/lib/origin-check";

let pass = 0, fail = 0;
const ok = (c: unknown, m: string) => { if (c) pass++; else { fail++; console.error("FAIL", m); } };

const keys = Object.keys(PLAN_LIMITS) as PlanKey[];
ok(PLAN_LIMITS.free.visualiser === false, "Free stays limited");
for (const k of keys) if (k !== "free") ok(PLAN_LIMITS[k].visualiser === true, `${k} unlocks the visualiser`);

// The plan table must say so, directly or through "Everything in …".
const says = (k: PlanKey): boolean => {
  const f = planFeatures(k);
  if (f.some((l) => /Revolt Visualiser/.test(l))) return true;
  const inh = f.find((l) => l.startsWith("Everything in "));
  if (!inh) return false;
  const parent = keys.find((p) => PLAN_LIMITS[p].name === inh.slice("Everything in ".length));
  return !!parent && says(parent);
};
for (const k of keys) ok(says(k), `${k} plan card mentions the visualiser`);
ok(planFeatures("free").some((l) => /720p/.test(l)), "Free card says 720p");
ok(!planFeatures("artist").some((l) => /720p/.test(l)), "Artist card doesn't say 720p");

ok(ROADMAP.find((r) => r.status === "Live now")?.items.some((i) => i.title === "Revolt Visualiser"), "roadmap lists it as live");

// The entitlement answer carries the plan's name and the flag, nothing about the user.
const route = readFileSync("src/app/api/visualiser/entitlement/route.ts", "utf8");
ok(/no-store/.test(route), "entitlement response is not cached");
const body = route.match(/NextResponse\.json\(\s*\{([^}]*)\}/)?.[1] ?? "";
ok(body && body.split(",").map((s) => s.split(":")[0].trim()).join() === "signedIn,plan,unlimited", "entitlement answer is signedIn, plan, unlimited and nothing else");

// The relaxed CSP stays scoped to /visualiser and is framed only by droplr itself.
const cfg = readFileSync("next.config.mjs", "utf8");
const vis = cfg.slice(cfg.indexOf('source: "/visualiser/:path*"'));
ok(/frame-ancestors 'self'/.test(vis), "visualiser CSP: frame-ancestors self");
ok((cfg.replace(/\/\/.*$/gm, "").match(/'unsafe-eval'/g) || []).length === 1, "unsafe-eval only in the visualiser CSP");
ok(/"connect-src 'self' blob: data:"/.test(vis), "visualiser connects to droplr.fm only (no outside sites)");
const toml = readFileSync("netlify.toml", "utf8");
ok(/connect-src 'self' blob: data:;/.test(toml) && !/huggingface|lrclib/.test(toml), "netlify.toml visualiser CSP matches: droplr.fm only");
const worker = readFileSync("public/visualiser/js/whisper-worker.js", "utf8");
ok(/env\.remoteHost = new URL\('\.\.\/models\/'/.test(worker), "speech model loads from droplr's own /visualiser/models");

// /visualiser must reach the static app, not the [slug] artist page, and no artist may claim the name.
ok(!/destination: "[^"]*visualiser\/index\.html"/.test(cfg), "no redirect shows /index.html in the address bar");
ok(!/source: "\/visualiser",/.test(cfg), "no Next rule for /visualiser (Netlify serves it; with trailingSlash off it would loop)");
for (const f of ["src/components/marketing/site-chrome.tsx", "src/app/sitemap.xml/route.ts", "src/lib/llms.ts", "src/app/legal/visualiser/page.tsx"])
  ok(!readFileSync(f, "utf8").includes("visualiser/index.html"), `${f} links to /visualiser/, not index.html`);
ok(!/<Link[^>]*href="\/visualiser/.test(readFileSync("src/app/legal/visualiser/page.tsx", "utf8")), "the app is linked with <a>, not next/link (client routing would hit [slug])");
ok(RESERVED_SLUGS.has("visualiser") && RESERVED_SLUGS.has("visualizer"), "visualiser is a reserved slug");

// Favourite presets synced to the account: the clean-up rules, and that the route is origin-checked.
const nf = normaliseFavs(["  A  ", "A", "", "B\u0000", "x".repeat(MAX_NAME + 1), "C"]);
ok(JSON.stringify(nf) === JSON.stringify(["A", "B", "C"]), `favourites are trimmed, de-duplicated and cleaned (${JSON.stringify(nf)})`);
ok(normaliseFavs(Array.from({ length: MAX_FAVS + 50 }, (_, i) => `p${i}`)).length === MAX_FAVS, "favourites are capped");
ok(normaliseFavs([]).length === 0, "no favourites stays empty");
ok(crossOriginWrite("PUT", "/api/visualiser/favourites", "https://evil.example", "droplr.fm"), "a cross-site write to the favourites is refused");
ok(!crossOriginWrite("PUT", "/api/visualiser/favourites", "https://droplr.fm", "droplr.fm"), "the visualiser's own writes are allowed");
const favRoute = readFileSync("src/app/api/visualiser/favourites/route.ts", "utf8");
ok(/where: \{ id: user\.id \}/.test(favRoute) && !/params|searchParams|userId/.test(favRoute.replace(/\/\*[\s\S]*?\*\//g, "")), "favourites are keyed by the session's own user, never an id from the request");
const appJs = readFileSync("public/visualiser/js/app.js", "utf8");
ok(/rv-milk-favs-merged/.test(appJs) && /keepalive: true/.test(appJs), "the app merges once, then treats the account as the source, and flushes on close");

console.log(`visualiser: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
