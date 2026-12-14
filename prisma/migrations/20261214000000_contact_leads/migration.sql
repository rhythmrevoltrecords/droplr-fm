-- Enquiries from the step-by-step contact page (/contact). Each answer is saved as it's given, so an
-- enquiry that stops halfway is kept ("partial"). See ContactLead in schema.prisma.
CREATE TABLE IF NOT EXISTS "ContactLead" (
  "id"         TEXT NOT NULL,
  "token"      TEXT NOT NULL,
  "need"       TEXT NOT NULL,
  "answers"    JSONB NOT NULL DEFAULT '{}',
  "name"       TEXT,
  "email"      TEXT,
  "phone"      TEXT,
  "status"     TEXT NOT NULL DEFAULT 'partial',
  "page"       TEXT,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"  TIMESTAMP(3) NOT NULL,
  "sentAt"     TIMESTAMP(3),
  "notifiedAt" TIMESTAMP(3),
  CONSTRAINT "ContactLead_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ContactLead_token_key" ON "ContactLead"("token");
CREATE INDEX IF NOT EXISTS "ContactLead_status_notifiedAt_updatedAt_idx" ON "ContactLead"("status", "notifiedAt", "updatedAt");
