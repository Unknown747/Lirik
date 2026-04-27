import { Router, type IRouter } from "express";
import { db, songsTable } from "@workspace/db";
import { eq, desc, and, isNotNull, lte } from "drizzle-orm";
import { getSettings } from "../lib/settings";

const router: IRouter = Router();

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function stripHtml(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

router.get("/rss.xml", async (_req, res) => {
  const settings = await getSettings();
  const baseUrl = settings.siteUrl.replace(/\/+$/, "");
  const siteName = settings.siteName || "Lirik CMS";
  const siteTagline = settings.siteTagline || "";

  const now = new Date();

  const songs = await db
    .select({
      slug: songsTable.slug,
      title: songsTable.title,
      artist: songsTable.artist,
      coverImage: songsTable.coverImage,
      metaDescription: songsTable.metaDescription,
      publishedAt: songsTable.publishedAt,
      createdAt: songsTable.createdAt,
      updatedAt: songsTable.updatedAt,
    })
    .from(songsTable)
    .where(
      and(
        eq(songsTable.status, "published"),
        isNotNull(songsTable.publishedAt),
        lte(songsTable.publishedAt, now),
      ),
    )
    .orderBy(desc(songsTable.publishedAt))
    .limit(50);

  const lastBuildDate = (
    songs[0]?.publishedAt ?? songs[0]?.updatedAt ?? now
  ).toUTCString();

  const items = songs
    .map((s) => {
      const link = `${baseUrl}/${s.slug}`;
      const pubDate = (s.publishedAt ?? s.createdAt).toUTCString();
      const description =
        stripHtml(s.metaDescription) || `Lirik lagu ${s.title} - ${s.artist}`;
      const enclosure = s.coverImage
        ? `\n      <enclosure url="${escapeXml(s.coverImage)}" type="image/jpeg" />`
        : "";
      return (
        `    <item>\n` +
        `      <title>${escapeXml(`${s.title} - ${s.artist}`)}</title>\n` +
        `      <link>${escapeXml(link)}</link>\n` +
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>\n` +
        `      <pubDate>${pubDate}</pubDate>\n` +
        `      <author>noreply@${baseUrl.replace(/^https?:\/\//, "")} (${escapeXml(s.artist)})</author>\n` +
        `      <description>${escapeXml(description)}</description>` +
        enclosure +
        `\n    </item>`
      );
    })
    .join("\n");

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
    `  <channel>\n` +
    `    <title>${escapeXml(siteName)}</title>\n` +
    `    <link>${escapeXml(baseUrl)}/</link>\n` +
    `    <atom:link href="${escapeXml(baseUrl)}/api/rss.xml" rel="self" type="application/rss+xml" />\n` +
    `    <description>${escapeXml(siteTagline || `Lirik lagu terbaru di ${siteName}`)}</description>\n` +
    `    <language>id-ID</language>\n` +
    `    <lastBuildDate>${lastBuildDate}</lastBuildDate>\n` +
    `    <ttl>60</ttl>\n` +
    items +
    `\n  </channel>\n` +
    `</rss>\n`;

  res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=600, s-maxage=600");
  res.send(xml);
});

export default router;
