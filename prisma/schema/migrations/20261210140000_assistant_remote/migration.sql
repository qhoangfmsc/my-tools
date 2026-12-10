-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AssistantChat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "claudeSessionId" TEXT,
    "model" TEXT NOT NULL DEFAULT 'sonnet',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "preview" TEXT NOT NULL DEFAULT '',
    "folders" TEXT NOT NULL DEFAULT '[]',
    "focus" TEXT NOT NULL DEFAULT '',
    "remote" TEXT NOT NULL DEFAULT '',
    "allowed" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_AssistantChat" ("allowed", "claudeSessionId", "createdAt", "focus", "folders", "id", "model", "pinned", "preview", "title", "updatedAt") SELECT "allowed", "claudeSessionId", "createdAt", "focus", "folders", "id", "model", "pinned", "preview", "title", "updatedAt" FROM "AssistantChat";
DROP TABLE "AssistantChat";
ALTER TABLE "new_AssistantChat" RENAME TO "AssistantChat";
CREATE INDEX "AssistantChat_updatedAt_idx" ON "AssistantChat"("updatedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

