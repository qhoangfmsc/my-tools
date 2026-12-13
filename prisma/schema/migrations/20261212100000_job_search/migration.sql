-- The "interview" mini app becomes "job-search" and grows a job finder and an application tracker. Existing data is kept.

ALTER TABLE "InterviewCv" RENAME TO "JobCv";
ALTER TABLE "InterviewJob" RENAME TO "JobReport";
ALTER TABLE "InterviewTopic" RENAME TO "JobTopic";
ALTER TABLE "InterviewQuestion" RENAME TO "JobQuestion";
ALTER TABLE "InterviewNote" RENAME TO "JobNote";

DROP INDEX "InterviewTopic_name_key";
CREATE UNIQUE INDEX "JobTopic_name_key" ON "JobTopic"("name");
DROP INDEX "InterviewQuestion_topicId_level_idx";
CREATE INDEX "JobQuestion_topicId_level_idx" ON "JobQuestion"("topicId", "level");

ALTER TABLE "JobReport" ADD COLUMN "postId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "JobNote" ADD COLUMN "postId" TEXT NOT NULL DEFAULT '';

CREATE TABLE "JobPost" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "url" TEXT NOT NULL DEFAULT '',
    "title" TEXT NOT NULL,
    "company" TEXT NOT NULL DEFAULT '',
    "location" TEXT NOT NULL DEFAULT '',
    "salary" TEXT NOT NULL DEFAULT '',
    "jd" TEXT NOT NULL,
    "postedAt" TEXT NOT NULL DEFAULT '',
    "keyword" TEXT NOT NULL DEFAULT '',
    "stage" TEXT NOT NULL DEFAULT 'found',
    "seen" BOOLEAN NOT NULL DEFAULT false,
    "appliedAt" DATETIME,
    "foundAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX "JobPost_key_key" ON "JobPost"("key");
CREATE INDEX "JobPost_stage_idx" ON "JobPost"("stage");

-- Settings key, the mini app id inside settings data (Home layout, locks) and the Claude chats focused on this mini app.
UPDATE "AppSetting" SET "key" = 'job-search' || substr("key", 10) WHERE "key" = 'interview' OR "key" LIKE 'interview-%';
UPDATE "AppSetting" SET "value" = replace("value", '"interview"', '"job-search"') WHERE "key" IN ('core', 'lock');
UPDATE "AssistantChat" SET "focus" = 'job-search' WHERE "focus" = 'interview';
