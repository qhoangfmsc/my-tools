-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_KetDevice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "mac" TEXT NOT NULL DEFAULT '',
    "blocked" BOOLEAN NOT NULL DEFAULT false,
    "firstSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_KetDevice" ("address", "blocked", "firstSeenAt", "id", "lastSeenAt", "name") SELECT "address", "blocked", "firstSeenAt", "id", "lastSeenAt", "name" FROM "KetDevice";
DROP TABLE "KetDevice";
ALTER TABLE "new_KetDevice" RENAME TO "KetDevice";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
