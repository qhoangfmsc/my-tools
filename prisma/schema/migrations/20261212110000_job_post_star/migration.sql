-- Posts the user marked to keep an eye on.
ALTER TABLE "JobPost" ADD COLUMN "starred" BOOLEAN NOT NULL DEFAULT false;
