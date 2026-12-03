import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { favsSchema, normaliseFavs } from "@/lib/visualiser-favs";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * The visualiser's favourite MilkDrop presets for whoever is signed in. Called by the static app at
 * /visualiser (same origin, session cookie). Keyed only by the session's own user id, so there is
 * no id in the request for anyone to swap. Any plan, Free included: favourites aren't gated.
 *
 * GET  → { favs }            (401 when signed out; the app then keeps them in the browser only)
 * PUT  { favs: string[] } → replaces the whole set and returns what was stored, after the same
 *      clean-up the app would see (trimmed, de-duplicated, capped).
 */
export async function GET() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { visualiserFavs: true } });
  return NextResponse.json({ favs: row?.visualiserFavs ?? [] }, { headers: NO_STORE });
}

export async function PUT(req: Request) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  const parsed = favsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Send { favs: [preset names] }" }, { status: 400, headers: NO_STORE });
  const favs = normaliseFavs(parsed.data.favs);
  await prisma.user.update({ where: { id: user.id }, data: { visualiserFavs: favs } });
  return NextResponse.json({ favs }, { headers: NO_STORE });
}
