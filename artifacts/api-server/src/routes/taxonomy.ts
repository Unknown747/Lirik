import { Router, type IRouter } from "express";
import { db, songsTable } from "@workspace/db";
import { sql, eq } from "drizzle-orm";
import { slugify } from "../lib/slug";
import { publicCache } from "../middlewares/cache";

const router: IRouter = Router();

router.get("/genres", publicCache(600, 1200), async (_req, res) => {
  const rows = await db
    .select({ genre: songsTable.genre, count: sql<number>`count(*)::int` })
    .from(songsTable)
    .where(eq(songsTable.status, "published"))
    .groupBy(songsTable.genre);

  const items = rows
    .filter((r) => r.genre && r.genre.trim().length > 0)
    .map((r) => ({
      name: r.genre as string,
      slug: slugify(r.genre as string),
      count: r.count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  res.json(items);
});

router.get("/tags", publicCache(600, 1200), async (_req, res) => {
  const rows = await db.execute<{ tag: string; count: number }>(sql`
    select t.tag as tag, count(*)::int as count
    from ${songsTable}, jsonb_array_elements_text(${songsTable.tags}) as t(tag)
    where ${songsTable.status} = 'published'
    group by t.tag
    order by count desc, t.tag asc
  `);

  const items = (rows.rows ?? rows).map((r: { tag: string; count: number }) => ({
    name: r.tag,
    slug: slugify(r.tag),
    count: r.count,
  }));

  res.json(items);
});

export default router;
