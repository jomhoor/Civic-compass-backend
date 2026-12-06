-- Reverses 20260319000000_flip_privacy_default_to_public, which set the column default to
-- PUBLIC and moved GHOST users to PUBLIC. Compass answers are political opinions
-- (GDPR Art. 9), so a profile is shared only after the user's explicit choice.

BEGIN;

-- New users are private by default (matches schema.prisma).
ALTER TABLE "User" ALTER COLUMN "sharingMode" SET DEFAULT 'GHOST';

-- When a user last chose their sharing mode themselves; null = never chosen in-app.
ALTER TABLE "User" ADD COLUMN "sharingModeChosenAt" TIMESTAMP(3);

-- Users who must be asked in-app before anything is shared again.
ALTER TABLE "User" ADD COLUMN "privacyPromptPending" BOOLEAN NOT NULL DEFAULT false;

-- Users created before that migration ran (2026-03-19 23:47:15 UTC) who are PUBLIC now.
-- Their earlier choice cannot be told apart in the data, so they go back to private and are
-- asked. privacyPromptPending = true also records exactly which rows this touched.
UPDATE "User"
SET "sharingMode" = 'GHOST', "privacyPromptPending" = true
WHERE "sharingMode" = 'PUBLIC'
  -- createdAt is TIMESTAMP(3) without time zone holding UTC (Prisma), so compare with a
  -- plain UTC timestamp; a TIMESTAMPTZ literal would shift with the session time zone.
  AND "createdAt" < TIMESTAMP '2026-03-19 23:47:15.153';

COMMIT;
