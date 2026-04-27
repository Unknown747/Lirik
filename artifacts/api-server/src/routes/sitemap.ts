import { Router, type IRouter } from "express";
import { db, songsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { getSettings } from "../lib/settings";
import { slugify } from "../lib/slug";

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

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

router.get("/sitemap.xml", async (_req, res) => {
  const settings = await getSettings();
  const baseUrl = settings.siteUrl.replace(/\/+$/, "");

  const [songs, artistRows, genreRows, tagRows] = await Promise.all([
    db
      .select({
        slug: songsTable.slug,
        updatedAt: songsTable.updatedAt,
      })
      .from(songsTable)
      .where(eq(songsTable.status, "published"))
      .orderBy(desc(songsTable.updatedAt))
      .limit(5000),
    db
      .selectDistinct({
        artistSlug: songsTable.artistSlug,
        artist: songsTable.artist,
      })
      .from(songsTable)
      .where(eq(songsTable.status, "published")),
    db
      .selectDistinct({ genre: songsTable.genre })
      .from(songsTable)
      .where(eq(songsTable.status, "published")),
    db.execute<{ tag: string }>(sql`
      select distinct t.tag as tag
      from ${songsTable}, jsonb_array_elements_text(${songsTable.tags}) as t(tag)
      where ${songsTable.status} = 'published'
    `),
  ]);

  const now = new Date().toISOString();
  const urls: { loc: string; lastmod: string; changefreq?: string; priority?: string }[] = [
    { loc: `${baseUrl}/`, lastmod: now, changefreq: "daily", priority: "1.0" },
    { loc: `${baseUrl}/search`, lastmod: now, changefreq: "weekly", priority: "0.6" },
    { loc: `${baseUrl}/about`, lastmod: now, changefreq: "monthly", priority: "0.5" },
    { loc: `${baseUrl}/privacy`, lastmod: now, changefreq: "yearly", priority: "0.3" },
    { loc: `${baseUrl}/peta-situs`, lastmod: now, changefreq: "weekly", priority: "0.4" },
  ];

  for (const s of songs) {
    urls.push({
      loc: `${baseUrl}/${s.slug}`,
      lastmod: s.updatedAt.toISOString(),
      changefreq: "weekly",
      priority: "0.8",
    });
  }
  for (const a of artistRows) {
    urls.push({
      loc: `${baseUrl}/artist/${a.artistSlug}`,
      lastmod: now,
      changefreq: "weekly",
      priority: "0.6",
    });
  }
  for (const g of genreRows) {
    if (g.genre && g.genre.trim().length > 0) {
      urls.push({
        loc: `${baseUrl}/genre/${slugify(g.genre)}`,
        lastmod: now,
        changefreq: "weekly",
        priority: "0.5",
      });
    }
  }
  const tagItems = (tagRows.rows ?? tagRows) as { tag: string }[];
  for (const t of tagItems) {
    if (t.tag && t.tag.trim().length > 0) {
      urls.push({
        loc: `${baseUrl}/tag/${slugify(t.tag)}`,
        lastmod: now,
        changefreq: "weekly",
        priority: "0.4",
      });
    }
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>` +
          (u.changefreq ? `\n    <changefreq>${u.changefreq}</changefreq>` : "") +
          (u.priority ? `\n    <priority>${u.priority}</priority>` : "") +
          `\n  </url>`,
      )
      .join("\n") +
    `\n</urlset>\n`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=900");
  res.send(xml);
});

router.get("/robots.txt", async (_req, res) => {
  const settings = await getSettings();
  const baseUrl = settings.siteUrl.replace(/\/+$/, "");
  const body =
    `User-agent: *\n` +
    `Allow: /\n` +
    `Disallow: /admin\n` +
    `Disallow: /admin/\n` +
    `Disallow: /sign-in\n` +
    `Disallow: /sign-up\n` +
    `Disallow: /api/\n` +
    `\n` +
    `Sitemap: ${baseUrl}/api/sitemap.xml\n`;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.send(body);
});

export default router;
