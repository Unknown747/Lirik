import { Router, type IRouter } from "express";
import { db, songsTable } from "@workspace/db";
import { eq, sql, desc, and } from "drizzle-orm";
import { GetArtistDetailParams } from "@workspace/api-zod";
import { toSongSummary } from "../lib/songSerializer";

const router: IRouter = Router();

router.get("/artists", async (_req, res) => {
  const rows = await db
    .select({
      name: songsTable.artist,
      slug: songsTable.artistSlug,
      songCount: sql<number>`count(*)::int`,
      latestCover: sql<string | null>`max(${songsTable.coverImage})`,
    })
    .from(songsTable)
    .where(eq(songsTable.status, "published"))
    .groupBy(songsTable.artist, songsTable.artistSlug)
    .orderBy(desc(sql`count(*)`))
    .limit(100);
  res.json(rows);
});

router.get("/artists/:slug", async (req, res) => {
  const { slug } = GetArtistDetailParams.parse(req.params);
  const songs = await db
    .select()
    .from(songsTable)
    .where(and(eq(songsTable.artistSlug, slug), eq(songsTable.status, "published")))
    .orderBy(desc(songsTable.createdAt));
  if (songs.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const totalViews = songs.reduce((acc, s) => acc + (s.views ?? 0), 0);
  res.json({
    name: songs[0]!.artist,
    slug,
    songCount: songs.length,
    latestCover: songs.find((s) => s.coverImage)?.coverImage ?? null,
    totalViews,
    songs: songs.map(toSongSummary),
  });
});

export default router;
