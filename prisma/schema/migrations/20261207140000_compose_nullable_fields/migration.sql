-- Tên bài bắt buộc (bài trống tên được đặt theo ngày tạo); lời và beat có thể null khi chưa có.
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ComposeSong" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "mediaKind" TEXT,
    "mediaRef" TEXT,
    "mediaName" TEXT,
    "semitones" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "marks" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ComposeSong" ("content", "createdAt", "id", "marks", "mediaKind", "mediaName", "mediaRef", "pinned", "semitones", "status", "title", "updatedAt")
SELECT
  NULLIF("content", ''),
  "createdAt", "id", "marks",
  CASE WHEN "mediaKind" IN ('youtube', 'file') THEN "mediaKind" ELSE NULL END,
  CASE WHEN "mediaKind" IN ('youtube', 'file') THEN NULLIF("mediaName", '') ELSE NULL END,
  CASE WHEN "mediaKind" IN ('youtube', 'file') THEN NULLIF("mediaRef", '') ELSE NULL END,
  "pinned", "semitones", "status",
  CASE WHEN trim("title") = '' THEN strftime('Sáng tác %d/%m/%Y %H:%M', "createdAt" / 1000, 'unixepoch', 'localtime') ELSE "title" END,
  "updatedAt"
FROM "ComposeSong";
DROP TABLE "ComposeSong";
ALTER TABLE "new_ComposeSong" RENAME TO "ComposeSong";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

