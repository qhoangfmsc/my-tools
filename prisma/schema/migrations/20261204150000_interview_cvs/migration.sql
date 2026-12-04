-- CreateTable
CREATE TABLE "InterviewCv" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "file" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "selected" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_InterviewJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "jdText" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL DEFAULT '',
    "cvs" JSONB NOT NULL,
    "analysis" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_InterviewJob" ("analysis", "createdAt", "id", "jdText", "title") SELECT "analysis", "createdAt", "id", "jdText", "title" FROM "InterviewJob";
DROP TABLE "InterviewJob";
ALTER TABLE "new_InterviewJob" RENAME TO "InterviewJob";
CREATE TABLE "new_InterviewNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_InterviewNote" ("content", "createdAt", "id", "updatedAt") SELECT "content", "createdAt", "id", "updatedAt" FROM "InterviewNote";
DROP TABLE "InterviewNote";
ALTER TABLE "new_InterviewNote" RENAME TO "InterviewNote";
CREATE TABLE "new_InterviewQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topicId" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT '',
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "say" TEXT NOT NULL DEFAULT '',
    "starred" BOOLEAN NOT NULL DEFAULT false,
    "manual" BOOLEAN NOT NULL DEFAULT false,
    "fromNote" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InterviewQuestion_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "InterviewTopic" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_InterviewQuestion" ("answer", "createdAt", "fromNote", "id", "level", "question", "starred", "topicId") SELECT "answer", "createdAt", "fromNote", "id", "level", "question", "starred", "topicId" FROM "InterviewQuestion";
DROP TABLE "InterviewQuestion";
ALTER TABLE "new_InterviewQuestion" RENAME TO "InterviewQuestion";
CREATE INDEX "InterviewQuestion_topicId_level_idx" ON "InterviewQuestion"("topicId", "level");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

