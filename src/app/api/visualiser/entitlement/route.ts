import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { planOf } from "@/lib/plans";

export const dynamic = "force-dynamic";

/**
 * What the visualiser at /visualiser may unlock for whoever is looking at it. Read by the page
 * itself (same origin, session cookie). Logged out, or a Free account: 720p and the droplr mark.
 * Any paid plan, comp plans included (they are folded into organization.plan): no limits.
 * Returns only the plan name — nothing about the account that a shared device could leak.
 */
export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  const plan = user ? planOf(user.organization.plan) : null;
  return NextResponse.json(
    { signedIn: !!user, plan: plan?.name ?? null, unlimited: !!plan?.visualiser },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
