-- Trạng thái bài còn ba giá trị: draft (Nháp), done (Hoàn thành), published (Xuất bản). Bài "done" giữ nguyên, "idea" và "writing" cũ thành draft.
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ComposeSong" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL DEFAULT '',
    "content" TEXT NOT NULL DEFAULT '',
    "mediaKind" TEXT NOT NULL DEFAULT 'none',
    "mediaRef" TEXT NOT NULL DEFAULT '',
    "mediaName" TEXT NOT NULL DEFAULT '',
    "semitones" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "marks" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ComposeSong" ("content", "createdAt", "id", "marks", "mediaKind", "mediaName", "mediaRef", "pinned", "semitones", "status", "title", "updatedAt") SELECT "content", "createdAt", "id", "marks", "mediaKind", "mediaName", "mediaRef", "pinned", "semitones", CASE WHEN "status" = 'done' THEN 'done' ELSE 'draft' END, "title", "updatedAt" FROM "ComposeSong";
DROP TABLE "ComposeSong";
ALTER TABLE "new_ComposeSong" RENAME TO "ComposeSong";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

