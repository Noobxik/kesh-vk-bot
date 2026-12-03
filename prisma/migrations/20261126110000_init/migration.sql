-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "ImportFormat" AS ENUM ('JSON', 'XLSX');

-- CreateEnum
CREATE TYPE "ImportMode" AS ENUM ('FULL_WEEK', 'PARTIAL_DATES');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('DRAFT', 'READY', 'PUBLISHED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ChangeKind" AS ENUM ('ADDED', 'REMOVED', 'MODIFIED', 'MOVED');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "VkEventStatus" AS ENUM ('RECEIVED', 'PROCESSING', 'PROCESSED', 'FAILED');

-- CreateTable
CREATE TABLE "Group" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "vkId" BIGINT NOT NULL,
    "groupId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSettings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "changeNotifications" BOOLEAN NOT NULL DEFAULT false,
    "announcementNotifications" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleImport" (
    "id" TEXT NOT NULL,
    "fileHash" TEXT NOT NULL,
    "sourceFileName" TEXT NOT NULL,
    "format" "ImportFormat" NOT NULL,
    "weekStart" DATE NOT NULL,
    "mode" "ImportMode" NOT NULL,
    "areas" JSONB NOT NULL,
    "confirmedEmptyAreas" JSONB NOT NULL DEFAULT '[]',
    "issues" JSONB NOT NULL DEFAULT '[]',
    "status" "ImportStatus" NOT NULL DEFAULT 'DRAFT',
    "createdByVkId" BIGINT,
    "baseRevisionIds" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ScheduleImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportItem" (
    "id" TEXT NOT NULL,
    "importId" TEXT NOT NULL,
    "ordinal" INTEGER NOT NULL DEFAULT 0,
    "sourceLocation" TEXT NOT NULL,
    "sourceRaw" JSONB NOT NULL,
    "parsed" JSONB,
    "issues" JSONB NOT NULL DEFAULT '[]',
    "resolution" JSONB,
    "resolvedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ImportItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleRevision" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "weekStart" DATE NOT NULL,
    "revision" INTEGER NOT NULL,
    "importId" TEXT,
    "createdByVkId" BIGINT,
    "publishedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "previousRevisionId" TEXT,

    CONSTRAINT "ScheduleRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleHead" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "weekStart" DATE NOT NULL,
    "revisionId" TEXT NOT NULL,

    CONSTRAINT "ScheduleHead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleCoverage" (
    "id" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "complete" BOOLEAN NOT NULL DEFAULT true,
    "confirmedEmpty" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ScheduleCoverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lesson" (
    "id" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "number" INTEGER NOT NULL,
    "startTime" TEXT,
    "startTimeKnown" BOOLEAN NOT NULL DEFAULT false,
    "endTime" TEXT,
    "endTimeKnown" BOOLEAN NOT NULL DEFAULT false,
    "subject" TEXT NOT NULL,
    "teacher" TEXT,
    "teacherKnown" BOOLEAN NOT NULL DEFAULT false,
    "address" TEXT,
    "addressKnown" BOOLEAN NOT NULL DEFAULT false,
    "room" TEXT,
    "roomKnown" BOOLEAN NOT NULL DEFAULT false,
    "subgroup" TEXT,
    "subgroupKnown" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "noteKnown" BOOLEAN NOT NULL DEFAULT false,
    "sourceFormat" "ImportFormat" NOT NULL,
    "sourceLocation" TEXT NOT NULL,
    "sourceRaw" JSONB,

    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleChange" (
    "id" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,
    "kind" "ChangeKind" NOT NULL,
    "beforeSnapshot" JSONB,
    "afterSnapshot" JSONB,
    "changedFields" JSONB NOT NULL DEFAULT '[]',
    "needsReview" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ScheduleChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "revisionId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "randomId" INTEGER NOT NULL,
    "changeIds" JSONB NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMPTZ(3),
    "sentAt" TIMESTAMPTZ(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessedVkEvent" (
    "eventId" TEXT NOT NULL,
    "groupId" INTEGER NOT NULL,
    "eventType" TEXT NOT NULL,
    "status" "VkEventStatus" NOT NULL DEFAULT 'RECEIVED',
    "payload" JSONB NOT NULL DEFAULT '{}',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMPTZ(3),
    "receivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMPTZ(3),
    "lastError" TEXT,

    CONSTRAINT "ProcessedVkEvent_pkey" PRIMARY KEY ("eventId")
);

-- CreateTable
CREATE TABLE "AdminAction" (
    "id" TEXT NOT NULL,
    "actorVkId" BIGINT,
    "action" TEXT NOT NULL,
    "importId" TEXT,
    "revisionId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Group_code_key" ON "Group"("code");

-- CreateIndex
CREATE UNIQUE INDEX "User_vkId_key" ON "User"("vkId");

-- CreateIndex
CREATE INDEX "User_groupId_idx" ON "User"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_userId_key" ON "UserSettings"("userId");

-- CreateIndex
CREATE INDEX "ScheduleImport_fileHash_idx" ON "ScheduleImport"("fileHash");

-- CreateIndex
CREATE INDEX "ScheduleImport_status_createdAt_idx" ON "ScheduleImport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ImportItem_importId_resolvedAt_idx" ON "ImportItem"("importId", "resolvedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ImportItem_importId_sourceLocation_key" ON "ImportItem"("importId", "sourceLocation");

-- CreateIndex
CREATE INDEX "ScheduleRevision_groupId_weekStart_publishedAt_idx" ON "ScheduleRevision"("groupId", "weekStart", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleRevision_groupId_weekStart_revision_key" ON "ScheduleRevision"("groupId", "weekStart", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleHead_revisionId_key" ON "ScheduleHead"("revisionId");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleHead_groupId_weekStart_key" ON "ScheduleHead"("groupId", "weekStart");

-- CreateIndex
CREATE INDEX "ScheduleCoverage_date_idx" ON "ScheduleCoverage"("date");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleCoverage_revisionId_date_key" ON "ScheduleCoverage"("revisionId", "date");

-- CreateIndex
CREATE INDEX "Lesson_revisionId_date_number_idx" ON "Lesson"("revisionId", "date", "number");

-- CreateIndex
CREATE INDEX "ScheduleChange_revisionId_needsReview_idx" ON "ScheduleChange"("revisionId", "needsReview");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_idempotencyKey_key" ON "Notification"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Notification_status_nextAttemptAt_idx" ON "Notification"("status", "nextAttemptAt");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_revisionId_key" ON "Notification"("userId", "revisionId");

-- CreateIndex
CREATE INDEX "ProcessedVkEvent_status_nextAttemptAt_idx" ON "ProcessedVkEvent"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "AdminAction_createdAt_idx" ON "AdminAction"("createdAt");

-- CreateIndex
CREATE INDEX "AdminAction_actorVkId_createdAt_idx" ON "AdminAction"("actorVkId", "createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportItem" ADD CONSTRAINT "ImportItem_importId_fkey" FOREIGN KEY ("importId") REFERENCES "ScheduleImport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleRevision" ADD CONSTRAINT "ScheduleRevision_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleRevision" ADD CONSTRAINT "ScheduleRevision_importId_fkey" FOREIGN KEY ("importId") REFERENCES "ScheduleImport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleRevision" ADD CONSTRAINT "ScheduleRevision_previousRevisionId_fkey" FOREIGN KEY ("previousRevisionId") REFERENCES "ScheduleRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleHead" ADD CONSTRAINT "ScheduleHead_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleHead" ADD CONSTRAINT "ScheduleHead_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ScheduleRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleCoverage" ADD CONSTRAINT "ScheduleCoverage_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ScheduleRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lesson" ADD CONSTRAINT "Lesson_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ScheduleRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleChange" ADD CONSTRAINT "ScheduleChange_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ScheduleRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ScheduleRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;
