-- CreateTable
CREATE TABLE "ComposeSong" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL DEFAULT '',
    "content" TEXT NOT NULL DEFAULT '',
    "mediaKind" TEXT NOT NULL DEFAULT 'none',
    "mediaRef" TEXT NOT NULL DEFAULT '',
    "mediaName" TEXT NOT NULL DEFAULT '',
    "semitones" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ComposeTake" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "songId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "file" TEXT NOT NULL,
    "seconds" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ComposeTake_songId_fkey" FOREIGN KEY ("songId") REFERENCES "ComposeSong" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ComposeTake_songId_idx" ON "ComposeTake"("songId");
