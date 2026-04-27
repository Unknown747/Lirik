import { Router, type IRouter } from "express";
import { db, songsTable } from "@workspace/db";
import { and, desc, asc, eq, ilike, sql, or, ne } from "drizzle-orm";
import {
  ListSongsQueryParams,
  CreateSongBody,
  UpdateSongBody,
  GetSongParams,
  GetSongBySlugParams,
  TrackSongViewParams,
  GetRelatedSongsParams,
  UpdateSongParams,
  DeleteSongParams,
} from "@workspace/api-zod";
import { buildSongSlug, slugify } from "../lib/slug";
import { toSongDto, toSongSummary, type SnippetOptions } from "../lib/songSerializer";
import { requireAuth } from "../middlewares/requireAuth";
import { publicCache } from "../middlewares/cache";
import { getSettings } from "../lib/settings";
import { getAdminUserId } from "../lib/auth";

async function publicSnippetOptions(licenseStatus: string | null | undefined): Promise<SnippetOptions | undefined> {
  const settings = await getSettings();
  const mode = settings.safety.snippetMode;
  if (mode === "off") return undefined;
  if (mode === "always") return { truncate: true, maxLines: settings.safety.snippetMaxLines };
  // auto: truncate when not verified/licensed
  if (licenseStatus === "verified" || licenseStatus === "licensed") return undefined;
  return { truncate: true, maxLines: settings.safety.snippetMaxLines };
}

const router: IRouter = Router();

router.get("/songs", publicCache(60, 300), async (req, res) => {
  const params = ListSongsQueryParams.parse(req.query);
  const conditions = [] as ReturnType<typeof eq>[];
  if (params.search) {
    const term = `%${params.search}%`;
    const orCond = or(
      ilike(songsTable.title, term),
      ilike(songsTable.artist, term),
      ilike(songsTable.tags as unknown as never, term),
    );
    if (orCond) conditions.push(orCond as ReturnType<typeof eq>);
  }
  if (params.artist) conditions.push(eq(songsTable.artistSlug, slugify(params.artist)));
  if (params.genre) {
    conditions.push(sql`lower(${songsTable.genre}) = ${params.genre.toLowerCase()}` as ReturnType<typeof eq>);
  }
  if (params.tag) {
    conditions.push(
      sql`exists (select 1 from jsonb_array_elements_text(${songsTable.tags}) as t(tag) where lower(t.tag) = ${params.tag.toLowerCase()})` as ReturnType<typeof eq>,
    );
  }
  if (params.status && params.status !== "all") {
    conditions.push(eq(songsTable.status, params.status));
  }
  if (params.language) conditions.push(eq(songsTable.language, params.language));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const orderBy = (() => {
    switch (params.sort) {
      case "popular":
        return [desc(songsTable.views), desc(songsTable.createdAt)];
      case "alphabetical":
        return [asc(songsTable.title)];
      case "recent":
      default:
        return [desc(songsTable.createdAt)];
    }
  })();

  const offset = (params.page - 1) * params.limit;

  const [items, totalRow] = await Promise.all([
    db
      .select()
      .from(songsTable)
      .where(where)
      .orderBy(...orderBy)
      .limit(params.limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(songsTable)
      .where(where),
  ]);

  res.json({
    items: items.map(toSongSummary),
    total: totalRow[0]?.count ?? 0,
    page: params.page,
    limit: params.limit,
  });
});

router.post("/songs", requireAuth, async (req, res) => {
  const body = CreateSongBody.parse(req.body);
  const baseSlug = body.slug && body.slug.length > 0 ? slugify(body.slug) : buildSongSlug(body.title, body.artist);
  const slug = await ensureUniqueSlug(baseSlug);
  const artistSlug = slugify(body.artist);
  let status = body.status ?? "draft";
  const licenseStatus = body.licenseStatus ?? "unverified";
  if (licenseStatus === "removed") {
    const settings = await getSettings();
    if (settings.safety.autoTakedownOnRemoved) status = "draft";
  }
  const publishedAt = status === "published" ? body.publishedAt ?? new Date() : body.publishedAt ?? null;
  const inserted = await db
    .insert(songsTable)
    .values({
      slug,
      title: body.title,
      artist: body.artist,
      artistSlug,
      year: body.year ?? null,
      genre: body.genre ?? null,
      lyrics: body.lyrics,
      meaning: body.meaning ?? null,
      facts: body.facts ?? [],
      coverImage: body.coverImage ?? null,
      coverAlt: body.coverAlt ?? null,
      metaTitle: body.metaTitle ?? null,
      metaDescription: body.metaDescription ?? null,
      focusKeyword: body.focusKeyword ?? null,
      tags: body.tags ?? [],
      language: body.language ?? "id",
      licenseSource: body.licenseSource ?? "unknown",
      licenseStatus,
      licenseSourceUrl: body.licenseSourceUrl ?? null,
      licenseNote: body.licenseNote ?? null,
      status,
      publishedAt,
      scheduledAt: body.scheduledAt ?? null,
    })
    .returning();
  res.status(201).json(toSongDto(inserted[0]!));
});

router.get("/songs/by-slug/:slug", publicCache(120, 600), async (req, res) => {
  const { slug } = GetSongBySlugParams.parse(req.params);
  const rows = await db.select().from(songsTable).where(eq(songsTable.slug, slug)).limit(1);
  if (rows.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const row = rows[0]!;
  const isAdmin = Boolean(getAdminUserId(req));
  const opts = isAdmin ? undefined : await publicSnippetOptions(row.licenseStatus);
  res.json(toSongDto(row, opts));
});

router.get("/songs/:id/related", publicCache(300, 600), async (req, res) => {
  const { id } = GetRelatedSongsParams.parse(req.params);
  const current = await db.select().from(songsTable).where(eq(songsTable.id, id)).limit(1);
  if (current.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const sameArtist = await db
    .select()
    .from(songsTable)
    .where(
      and(
        eq(songsTable.artistSlug, current[0]!.artistSlug),
        ne(songsTable.id, id),
        eq(songsTable.status, "published"),
      ),
    )
    .orderBy(desc(songsTable.views))
    .limit(6);
  let combined = sameArtist;
  if (combined.length < 6) {
    const fillers = await db
      .select()
      .from(songsTable)
      .where(and(ne(songsTable.id, id), eq(songsTable.status, "published")))
      .orderBy(desc(songsTable.views))
      .limit(6 - combined.length);
    const ids = new Set(combined.map((s) => s.id));
    combined = [...combined, ...fillers.filter((s) => !ids.has(s.id))].slice(0, 6);
  }
  res.json(combined.map(toSongSummary));
});

router.post("/songs/:id/view", async (req, res) => {
  const { id } = TrackSongViewParams.parse(req.params);
  const updated = await db
    .update(songsTable)
    .set({ views: sql`${songsTable.views} + 1` })
    .where(eq(songsTable.id, id))
    .returning({ views: songsTable.views });
  if (updated.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({ views: updated[0]!.views });
});

router.get("/songs/link-map", publicCache(600, 1800), async (req, res) => {
  const rows = await db
    .select({
      slug: songsTable.slug,
      title: songsTable.title,
      artist: songsTable.artist,
      artistSlug: songsTable.artistSlug,
      genre: songsTable.genre,
      tags: songsTable.tags,
    })
    .from(songsTable)
    .where(eq(songsTable.status, "published"))
    .orderBy(desc(songsTable.views));
  res.json(rows);
});

router.get("/songs/:id", publicCache(60, 300), async (req, res) => {
  const { id } = GetSongParams.parse(req.params);
  const rows = await db.select().from(songsTable).where(eq(songsTable.id, id)).limit(1);
  if (rows.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const row = rows[0]!;
  const isAdmin = Boolean(getAdminUserId(req));
  const opts = isAdmin ? undefined : await publicSnippetOptions(row.licenseStatus);
  res.json(toSongDto(row, opts));
});

router.put("/songs/:id", requireAuth, async (req, res) => {
  const { id } = UpdateSongParams.parse(req.params);
  const body = UpdateSongBody.parse(req.body);
  const existing = await db.select().from(songsTable).where(eq(songsTable.id, id)).limit(1);
  if (existing.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const current = existing[0]!;
  const wantSlug =
    body.slug && body.slug.length > 0 ? slugify(body.slug) : buildSongSlug(body.title, body.artist);
  const slug = wantSlug !== current.slug ? await ensureUniqueSlug(wantSlug, id) : current.slug;
  let status = body.status ?? current.status;
  const licenseStatus = body.licenseStatus ?? current.licenseStatus ?? "unverified";
  if (licenseStatus === "removed") {
    const settings = await getSettings();
    if (settings.safety.autoTakedownOnRemoved) status = "draft";
  }
  const publishedAt =
    status === "published" && !current.publishedAt
      ? body.publishedAt ?? new Date()
      : body.publishedAt ?? current.publishedAt;

  const updated = await db
    .update(songsTable)
    .set({
      slug,
      title: body.title,
      artist: body.artist,
      artistSlug: slugify(body.artist),
      year: body.year ?? null,
      genre: body.genre ?? null,
      lyrics: body.lyrics,
      meaning: body.meaning ?? null,
      facts: body.facts ?? [],
      coverImage: body.coverImage ?? null,
      coverAlt: body.coverAlt ?? null,
      metaTitle: body.metaTitle ?? null,
      metaDescription: body.metaDescription ?? null,
      focusKeyword: body.focusKeyword ?? null,
      tags: body.tags ?? [],
      language: body.language ?? current.language,
      licenseSource: body.licenseSource ?? current.licenseSource ?? "unknown",
      licenseStatus,
      licenseSourceUrl: body.licenseSourceUrl ?? null,
      licenseNote: body.licenseNote ?? null,
      status,
      publishedAt,
      scheduledAt: body.scheduledAt ?? null,
      updatedAt: new Date(),
    })
    .where(eq(songsTable.id, id))
    .returning();
  res.json(toSongDto(updated[0]!));
});

router.delete("/songs/:id", requireAuth, async (req, res) => {
  const { id } = DeleteSongParams.parse(req.params);
  await db.delete(songsTable).where(eq(songsTable.id, id));
  res.status(204).end();
});

async function ensureUniqueSlug(base: string, excludeId?: string): Promise<string> {
  const cleanBase = base.length > 0 ? base : "lagu";
  let candidate = cleanBase;
  let n = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await db
      .select({ id: songsTable.id })
      .from(songsTable)
      .where(eq(songsTable.slug, candidate))
      .limit(1);
    if (existing.length === 0 || (excludeId && existing[0]!.id === excludeId)) {
      return candidate;
    }
    candidate = `${cleanBase}-${n}`;
    n += 1;
  }
}

export default router;
