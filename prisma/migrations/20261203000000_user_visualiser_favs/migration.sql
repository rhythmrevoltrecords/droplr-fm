-- The MilkDrop presets a login has starred in the Revolt Visualiser, so they follow the person
-- to any browser they sign in on.
--
-- A TEXT[] on User, like guidesDismissed: per login, read and written as one set, never queried
-- by preset, and bounded (lib/visualiser-favs caps it). NOT NULL with a default so every existing
-- login reads as "no favourites" without a backfill. Goes with the User row on account deletion.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "visualiserFavs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
