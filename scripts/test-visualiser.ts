/**
 * Revolt Visualiser plan rules. Pure: no database, no server.
 * The visualiser itself is a static app in public/visualiser; droplr only tells it whether the
 * signed-in account's plan unlocks it, from PLAN_LIMITS.visualiser.
 */
import { PLAN_LIMITS, type PlanKey } from "../src/lib/plans";
import { planFeatures } from "../src/lib/plan-copy";
import { ROADMAP } from "../src/lib/roadmap";
import { readFileSync } from "node:fs";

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
ok(/connect-src[^"]*https:\/\/lrclib\.net/.test(vis) && /connect-src[^"]*\*\.hf\.co/.test(vis), "visualiser CSP allows the lyric lookups");

console.log(`visualiser: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
