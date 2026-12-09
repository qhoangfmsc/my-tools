-- Renames accent-less Vietnamese names to English, keeping the existing data.

-- Chat room tables: Ket* -> Chat*
ALTER TABLE "KetRoom" RENAME TO "ChatRoom";
ALTER TABLE "KetMessage" RENAME TO "ChatMessage";
ALTER TABLE "KetShare" RENAME TO "ChatShare";
ALTER TABLE "KetDevice" RENAME TO "ChatDevice";

DROP INDEX "KetMessage_roomId_id_idx";
CREATE INDEX "ChatMessage_roomId_id_idx" ON "ChatMessage"("roomId", "id");
DROP INDEX "KetShare_roomId_idx";
CREATE INDEX "ChatShare_roomId_idx" ON "ChatShare"("roomId");

-- Mini app settings keys: ket-noi-* -> chat-room-*, may-tinh-* -> system-monitor-*
UPDATE "AppSetting" SET "key" = 'chat-room' || substr("key", 8) WHERE "key" = 'ket-noi' OR "key" LIKE 'ket-noi-%';
UPDATE "AppSetting" SET "key" = 'system-monitor' || substr("key", 9) WHERE "key" = 'may-tinh' OR "key" LIKE 'may-tinh-%';

-- Mini app ids inside settings data (starred apps, positions on Home) and the names of festival background effects.
UPDATE "AppSetting" SET "value" = replace(replace(replace(replace("value",
  '"ket-noi"', '"chat-room"'), '"may-tinh"', '"system-monitor"'),
  '"effect":"tet"', '"effect":"lunar-new-year"'), '"effect":"trungthu"', '"effect":"mid-autumn"')
WHERE "key" = 'core';
