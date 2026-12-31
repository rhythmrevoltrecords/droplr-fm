-- When a login last closed the "due on release plans" card on the dashboard. Work that came due up
-- to this moment stays hidden for them; anything due later brings the card back.
--
-- One timestamp rather than a row per task: it can't grow, and built-in steps have no row to hang a
-- dismissal on. Nullable, so every existing login reads as "never closed" with no backfill.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "dueWorkClosedAt" TIMESTAMP(3);
