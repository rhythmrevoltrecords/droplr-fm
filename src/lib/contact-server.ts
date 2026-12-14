import { prisma } from "./db";
import { emailConfigured, sendBatch } from "./email";
import { esc } from "./email-design";
import { CONTACT } from "./legal";
import { needLabel, questionsFor, type Need } from "./contact-flow";

/** Which inbox hears about each kind of enquiry. */
export const inboxFor = (need: string) =>
  need === "account" || need === "fan" ? CONTACT.support : need === "billing" ? CONTACT.billing : CONTACT.hello;

export type Lead = { id: string; need: string; answers: Record<string, string>; name: string | null; email: string | null; createdAt: Date; page: string | null };

const lines = (l: Lead) => questionsFor(l.need as Need).filter((q) => l.answers[q.key]).map((q) => [q.ask, l.answers[q.key]] as const);

/** Tell the team: a finished enquiry, or one that stopped halfway (with what they answered). */
export async function notifyTeam(l: Lead, finished: boolean) {
  if (!emailConfigured()) return;
  const rows = lines(l);
  const who = l.name || l.email || "Someone";
  await sendBatch([{
    to: inboxFor(l.need),
    replyTo: l.email,
    subject: `${finished ? "" : "Unfinished: "}${needLabel(l.need)} · ${who}`,
    text: `${finished ? "" : "They stopped before sending. Here's what they answered.\n\n"}${rows.map(([q, a]) => `${q}\n${a}`).join("\n\n")}\n\nFrom ${l.page ?? "the contact page"}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px;color:#111">${finished ? "" : `<p style="color:#8a5300"><b>They stopped before sending.</b> Here's what they answered.</p>`}<p style="font-size:13px;color:#666">${esc(needLabel(l.need))}</p><dl>${rows.map(([q, a]) => `<dt style="color:#666;font-size:13px;margin-top:12px">${esc(q)}</dt><dd style="margin:2px 0 0;white-space:pre-wrap">${esc(a)}</dd>`).join("")}</dl><p style="color:#888;font-size:12px;margin-top:20px">Reply to this email to answer them.</p></div>`,
  }]);
}

/** A copy for the person, so they know it arrived. */
export async function confirmToSender(l: Lead) {
  if (!emailConfigured() || !l.email) return;
  const first = (l.name ?? "").split(" ")[0] || "there";
  await sendBatch([{
    to: l.email,
    replyTo: inboxFor(l.need),
    fromName: "droplr.fm",
    subject: `We've got your message: ${needLabel(l.need)}`,
    text: `Hi ${first},\n\nThanks for getting in touch. We'll reply within one business day.\n\nReply to this email to add anything.\n\ndroplr.fm`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:520px;color:#111"><p>Hi ${esc(first)},</p><p>Thanks for getting in touch. We'll reply within one business day.</p><p style="color:#666;font-size:14px">Reply to this email to add anything.</p><p>droplr.fm</p></div>`,
  }]);
}

/**
 * Enquiries that stopped halfway after leaving an email: tell the team once, 30 minutes after the last
 * answer. Also deletes enquiries older than 12 months.
 */
export async function sweepContactLeads(deadline: number) {
  const cutoff = new Date(Date.now() - 30 * 60_000);
  const due = await prisma.contactLead.findMany({ where: { status: "partial", email: { not: null }, notifiedAt: null, updatedAt: { lt: cutoff } }, take: 20 });
  let n = 0;
  for (const l of due) {
    if (Date.now() > deadline) break;
    const claimed = await prisma.contactLead.updateMany({ where: { id: l.id, notifiedAt: null }, data: { notifiedAt: new Date() } });
    if (!claimed.count) continue;
    await notifyTeam({ ...l, answers: (l.answers ?? {}) as Record<string, string> }, false).catch((e) => console.error("[contact] unfinished notify", e));
    n++;
  }
  await prisma.contactLead.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 365 * 86_400_000) } } });
  return n;
}
