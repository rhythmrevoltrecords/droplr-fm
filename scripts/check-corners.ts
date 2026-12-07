/**
 * Concentric corners. A rounded element inside a rounded element looks right when
 *
 *   inner radius = outer radius - outer border - outer padding
 *
 * and, with a lot of padding, never less than half the outer radius. It only matters where the
 * child sits near the parent's corners, so parents with more than 12px of padding are skipped,
 * as are pills (rounded-full) and absolutely positioned children (badges, overlays).
 *
 * Reads every .tsx under src with the TypeScript parser, finds rounded children of rounded
 * parents, and fails on any that are 3px or more off. It only sees class names written as string
 * literals in className (including inside cn(...) and template strings); radii set through a
 * component's own classes (Card, Button) are invisible to it.
 *
 * Hand-checked exceptions go in ALLOW below as "path/from/repo/root.tsx :: a unique piece of the
 * child's className". Matching on the class text rather than a line number keeps entries valid as
 * the file moves around.
 *
 *   npm run check:corners
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";

const ALLOW: string[] = [
  // "src/components/example.tsx :: rounded-lg px-3 py-2",
];

const ROOT = join(import.meta.dirname, "..");
const TOLERANCE = 3;
const MAX_PADDING = 12;

/** Radius in px for each rounded-* size. Mirrors tailwind.config.ts: lg = --radius (12px), md = 10, sm = 8. */
const RADIUS: Record<string, number> = { none: 0, sm: 8, "": 4, md: 10, lg: 12, xl: 12, "2xl": 16, "3xl": 24 };

/** "4" -> 16 (Tailwind spacing), "[6px]" -> 6, "[0.5rem]" -> 8. */
function px(v: string): number | null {
  const arb = v.match(/^\[(\d*\.?\d+)(px|rem)\]$/);
  if (arb) return arb[2] === "rem" ? Number(arb[1]) * 16 : Number(arb[1]);
  return /^\d*\.?\d+$/.test(v) ? Number(v) * 4 : null;
}

type Box = { radius: number | null; pill: boolean; border: number; padding: number; positioned: boolean };

function parse(cls: string): Box {
  const box: Box = { radius: null, pill: false, border: 0, padding: 0, positioned: false };
  const pads: number[] = [];
  for (const raw of cls.split(/\s+/)) {
    if (!raw || raw.includes(":")) continue; // variants (sm:, hover:, group-open:) don't describe the resting shape
    const t = raw.replace(/^!/, "");
    let m = t.match(/^rounded(?:-(?:t|b|l|r|tl|tr|bl|br|s|e|ss|se|es|ee))?(?:-(.+))?$/);
    if (m) {
      const k = m[1] ?? "";
      if (k === "full" || k === "[999px]" || k === "[50%]") box.pill = true;
      else {
        const r = k in RADIUS ? RADIUS[k] : px(k);
        if (r !== null) box.radius = Math.max(box.radius ?? 0, r);
      }
      continue;
    }
    if (t === "border") box.border = 1;
    else if ((m = t.match(/^border-(\d)$/))) box.border = Number(m[1]);
    else if ((m = t.match(/^p[xy]?-(.+)$/))) { const p = px(m[1]); if (p !== null) pads.push(p); }
    else if (t === "absolute" || t === "fixed") box.positioned = true;
  }
  box.padding = pads.length ? Math.min(...pads) : 0;
  return box;
}

/** Every string literal inside the className attribute, joined. */
function classOf(el: ts.JsxOpeningLikeElement): string {
  const attr = el.attributes.properties.find((p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText() === "className");
  if (!attr?.initializer) return "";
  const out: string[] = [];
  const walk = (n: ts.Node) => {
    if (ts.isStringLiteralLike(n)) out.push(n.text);
    else if (ts.isTemplateExpression(n)) { out.push(n.head.text); for (const s of n.templateSpans) out.push(s.literal.text); }
    ts.forEachChild(n, walk);
  };
  walk(attr.initializer);
  return out.join(" ");
}

/** The elements rendered directly inside `n`: through fragments, conditionals and .map() callbacks, not through another element. */
function children(n: ts.JsxElement): ts.JsxOpeningLikeElement[] {
  const res: ts.JsxOpeningLikeElement[] = [];
  const visit = (c: ts.Node) => {
    if (ts.isJsxElement(c)) res.push(c.openingElement);
    else if (ts.isJsxSelfClosingElement(c)) res.push(c);
    else if (!ts.isJsxText(c) && !ts.isJsxAttributes(c)) ts.forEachChild(c, visit);
  };
  n.children.forEach(visit);
  return res;
}

function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) files(p, out);
    else if (p.endsWith(".tsx")) out.push(p);
  }
  return out;
}

const problems: string[] = [];
const allowUsed = new Set<string>();
for (const file of files(join(ROOT, "src"))) {
  const rel = relative(ROOT, file);
  const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node: ts.Node) => {
    if (ts.isJsxElement(node)) {
      const outer = parse(classOf(node.openingElement));
      if (outer.radius && !outer.pill && outer.padding <= MAX_PADDING) {
        for (const child of children(node)) {
          const cls = classOf(child);
          const inner = parse(cls);
          if (!inner.radius || inner.pill || inner.positioned) continue;
          const want = Math.max(outer.radius - outer.border - outer.padding, outer.radius / 2);
          if (Math.abs(inner.radius - want) < TOLERANCE) continue;
          const allowed = ALLOW.find((a) => { const [f, snip] = a.split(" :: "); return f === rel && cls.includes(snip); });
          if (allowed) { allowUsed.add(allowed); continue; }
          const { line } = sf.getLineAndCharacterOfPosition(child.getStart());
          problems.push(`${rel}:${line + 1}  outer ${outer.radius}px (border ${outer.border}, padding ${outer.padding}) holds ${inner.radius}px; want ~${Math.round(want)}px`);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

for (const a of ALLOW) if (!allowUsed.has(a)) problems.push(`allowlist entry matches nothing (delete it): ${a}`);

if (problems.length) {
  console.error(`Concentric corners: ${problems.length} problem(s)\n`);
  for (const p of problems) console.error(`  ${p}`);
  console.error(`\ninner = outer - border - padding, never below half the outer. Fix the radius, or add a hand-checked entry to ALLOW in scripts/check-corners.ts.`);
  process.exit(1);
}
console.log("Concentric corners: all nested radii fit.");
