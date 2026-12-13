-- Adding a column leaves the rows and the playlists pointing at them in place.
ALTER TABLE "MusicTrack" ADD COLUMN "sharedKey" TEXT NOT NULL DEFAULT '';
