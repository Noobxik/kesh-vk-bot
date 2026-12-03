ALTER TABLE "ScheduleImport"
  ADD COLUMN "publicationHash" TEXT,
  ADD COLUMN "sourceFile" BYTEA,
  ADD COLUMN "editVersion" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "ProcessedVkEvent"
  ADD COLUMN "queueSequence" BIGSERIAL;

CREATE UNIQUE INDEX "ProcessedVkEvent_queueSequence_key"
  ON "ProcessedVkEvent" ("queueSequence");

CREATE INDEX "ProcessedVkEvent_payload_vkId_sequence_idx"
  ON "ProcessedVkEvent" (("payload" ->> 'vkId'), "queueSequence");
