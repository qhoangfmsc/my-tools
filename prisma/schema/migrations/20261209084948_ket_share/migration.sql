-- CreateTable
CREATE TABLE "KetShare" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "roomId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_KetMessage" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "roomId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "host" BOOLEAN NOT NULL DEFAULT false,
    "text" TEXT NOT NULL,
    "share" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KetMessage_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "KetRoom" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_KetMessage" ("createdAt", "host", "id", "name", "roomId", "senderId", "text") SELECT "createdAt", "host", "id", "name", "roomId", "senderId", "text" FROM "KetMessage";
DROP TABLE "KetMessage";
ALTER TABLE "new_KetMessage" RENAME TO "KetMessage";
CREATE INDEX "KetMessage_roomId_id_idx" ON "KetMessage"("roomId", "id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "KetShare_roomId_idx" ON "KetShare"("roomId");
