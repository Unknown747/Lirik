import { Router, type IRouter } from "express";
import { db, songsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/sitemap", async (_req, res) => {
  const songs = await db
    .select({
      slug: songsTable.slug,
      updatedAt: songsTable.updatedAt,
    })
    .from(songsTable)
    .where(eq(songsTable.status, "published"))
    .orderBy(desc(songsTable.updatedAt))
    .limit(5000);

  res.json(
    songs.map((s) => ({
      slug: s.slug,
      updatedAt: s.updatedAt.toISOString(),
      type: "song",
    })),
  );
});

export default router;
