-- AlterTable
ALTER TABLE "ComposeSong" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'idea';
ALTER TABLE "ComposeSong" ADD COLUMN "pinned" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ComposeSong" ADD COLUMN "marks" TEXT NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "ComposeTake" ADD COLUMN "best" BOOLEAN NOT NULL DEFAULT false;
