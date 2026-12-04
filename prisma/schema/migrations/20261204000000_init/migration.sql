-- CreateTable
CREATE TABLE "AppSetting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" JSONB NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "VoiceSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "claudeSessionId" TEXT,
    "model" TEXT NOT NULL DEFAULT 'haiku',
    "context" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "VoiceMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "inputType" TEXT NOT NULL DEFAULT 'Text',
    "status" TEXT NOT NULL DEFAULT 'done',
    "error" TEXT,
    "prompt" TEXT,
    "model" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VoiceMessage_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "VoiceSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VoiceSegment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "messageId" TEXT,
    "source" TEXT NOT NULL,
    "language" TEXT,
    "content" TEXT NOT NULL,
    "originalContent" TEXT NOT NULL,
    "vietnamese" TEXT,
    "startMs" INTEGER NOT NULL,
    "endMs" INTEGER NOT NULL,
    "isFinal" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VoiceSegment_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "VoiceSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VoiceSegment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "VoiceMessage" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "VoiceSession_updatedAt_idx" ON "VoiceSession"("updatedAt");

-- CreateIndex
CREATE INDEX "VoiceMessage_sessionId_createdAt_idx" ON "VoiceMessage"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "VoiceSegment_sessionId_createdAt_idx" ON "VoiceSegment"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "VoiceSegment_messageId_idx" ON "VoiceSegment"("messageId");

