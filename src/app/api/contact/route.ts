import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { NEEDS, questionsFor, type Need } from "@/lib/contact-flow";
import { confirmToSender, notifyTeam } from "@/lib/contact-server";
import { prisma } from "@/lib/db";
import { allow, ipKey } from "@/lib/throttle";
import { clientIp } from "@/lib/tracking";

const Token = z.string().regex(/^[a-f0-9]{32}$/);
const needs = NEEDS.map((n) => n.id) as [Need, ...Need[]];
const TEN_MIN = 10 * 60_000;

/** Step 1: what they need. Starts an enquiry and returns its token for the next answers. */
export async function POST(req: Request) {
  const b = z.object({ need: z.enum(needs), page: z.string().max(200).optional(), website: z.string().max(0).optional() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Pick what you need help with." }, { status: 400 });
  if (!(await allow(ipKey("contact-start", clientIp(req.headers)), 15, TEN_MIN))) return NextResponse.json({ error: "Lots of messages from your connection. Try again in a few minutes." }, { status: 429 });
  const token = randomBytes(16).toString("hex");
  await prisma.contactLead.create({ data: { token, need: b.data.need, page: b.data.page ?? null } });
  return NextResponse.json({ token });
}

/** Each later answer, saved as it's given. */
export async function PATCH(req: Request) {
  const b = z.object({ token: Token, key: z.string().regex(/^[a-z]{2,20}$/), value: z.string().trim().max(3000) }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Check that answer." }, { status: 400 });
  if (!(await allow(ipKey("contact-answer", clientIp(req.headers)), 120, TEN_MIN))) return NextResponse.json({ error: "Slow down a little and try again." }, { status: 429 });
  const l = await prisma.contactLead.findUnique({ where: { token: b.data.token } });
  if (!l) return NextResponse.json({ error: "Start again from the first question." }, { status: 404 });
  if (l.status === "sent") return NextResponse.json({ ok: true });
  const q = questionsFor(l.need as Need).find((x) => x.key === b.data.key);
  if (!q) return NextResponse.json({ error: "Check that answer." }, { status: 400 });
  let v = b.data.value;
  if (q.kind === "email") {
    const e = z.email().max(120).safeParse(v.toLowerCase());
    if (!e.success) return NextResponse.json({ error: "Check your email address." }, { status: 400 });
    v = e.data;
  }
  if (q.kind === "choice" && v && !q.options.includes(v)) return NextResponse.json({ error: "Pick one of the options." }, { status: 400 });
  if (q.kind !== "long" && v.length > 200) return NextResponse.json({ error: "That's a bit long." }, { status: 400 });
  const answers = { ...((l.answers ?? {}) as Record<string, string>), [q.key]: v };
  if (!v) delete answers[q.key];
  await prisma.contactLead.update({
    where: { id: l.id },
    data: { answers, ...(q.kind === "email" ? { email: v } : q.key === "name" ? { name: v.slice(0, 80) } : {}) },
  });
  return NextResponse.json({ ok: true });
}

/** The last step: send it. */
export async function PUT(req: Request) {
  const b = z.object({ token: Token, website: z.string().max(0).optional() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Start again from the first question." }, { status: 400 });
  if (!(await allow(ipKey("contact-send", clientIp(req.headers)), 8, TEN_MIN))) return NextResponse.json({ error: "Lots of messages from your connection. Try again in a few minutes." }, { status: 429 });
  const l = await prisma.contactLead.findUnique({ where: { token: b.data.token } });
  if (!l) return NextResponse.json({ error: "Start again from the first question." }, { status: 404 });
  if (l.status === "sent") return NextResponse.json({ ok: true });
  const answers = (l.answers ?? {}) as Record<string, string>;
  const missing = questionsFor(l.need as Need).find((q) => !("optional" in q && q.optional) && !answers[q.key]);
  if (missing) return NextResponse.json({ error: "A question still needs an answer.", key: missing.key }, { status: 400 });
  const claimed = await prisma.contactLead.updateMany({ where: { id: l.id, status: "partial" }, data: { status: "sent", sentAt: new Date() } });
  if (claimed.count) {
    const lead = { ...l, answers };
    await notifyTeam(lead, true).catch((e) => console.error("[contact] notify", e));
    await confirmToSender(lead).catch((e) => console.error("[contact] confirm", e));
  }
  return NextResponse.json({ ok: true });
}
