import { Router, type IRouter } from "express";
import { db, songsTable } from "@workspace/db";
import { eq, sql, desc } from "drizzle-orm";
import { toSongSummary } from "../lib/songSerializer";

const router: IRouter = Router();

router.get("/stats", async (_req, res) => {
  const [counts, recentSongs, topSongs, topArtistsRows, langRows] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        published: sql<number>`coalesce(sum(case when status='published' then 1 else 0 end),0)::int`,
        draft: sql<number>`coalesce(sum(case when status='draft' then 1 else 0 end),0)::int`,
        scheduled: sql<number>`coalesce(sum(case when status='scheduled' then 1 else 0 end),0)::int`,
        views: sql<number>`coalesce(sum(views),0)::int`,
        artists: sql<number>`count(distinct artist_slug)::int`,
      })
      .from(songsTable),
    db.select().from(songsTable).orderBy(desc(songsTable.createdAt)).limit(8),
    db
      .select()
      .from(songsTable)
      .where(eq(songsTable.status, "published"))
      .orderBy(desc(songsTable.views))
      .limit(8),
    db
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
      .limit(6),
    db
      .select({
        language: songsTable.language,
        count: sql<number>`count(*)::int`,
      })
      .from(songsTable)
      .where(eq(songsTable.status, "published"))
      .groupBy(songsTable.language)
      .orderBy(desc(sql`count(*)`)),
  ]);

  const c = counts[0] ?? {
    total: 0,
    published: 0,
    draft: 0,
    scheduled: 0,
    views: 0,
    artists: 0,
  };

  res.json({
    totalSongs: c.total,
    publishedCount: c.published,
    draftCount: c.draft,
    scheduledCount: c.scheduled,
    totalViews: c.views,
    totalArtists: c.artists,
    recentSongs: recentSongs.map(toSongSummary),
    topSongs: topSongs.map(toSongSummary),
    topArtists: topArtistsRows,
    languageBreakdown: langRows,
  });
});

export default router;
