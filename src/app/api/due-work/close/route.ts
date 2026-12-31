import { NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const closeSchema = z.object({ through: z.string().datetime() });

/**
 * POST { through } closes the dashboard's "due on release plans" card for this login, up to the
 * newest item it was showing. Nothing is ticked off: the plan and its reminders are untouched.
 *
 * `through` comes from the page rather than being "now", so something that came due while the tab
 * sat open isn't closed unseen. It is capped at now, and only ever moves forward, so an older tab
 * can't bring back what a newer one closed.
 */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = closeSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Send { through: date }" }, { status: 400 });

  const through = new Date(Math.min(new Date(parsed.data.through).getTime(), Date.now()));
  await prisma.user.updateMany({
    where: { id: user.id, OR: [{ dueWorkClosedAt: null }, { dueWorkClosedAt: { lt: through } }] },
    data: { dueWorkClosedAt: through },
  });
  return NextResponse.json({ ok: true });
}
