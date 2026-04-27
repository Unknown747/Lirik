import { Router, type IRouter } from "express";
import { db, songsTable, commentsTable, songRequestsTable, dmcaReportsTable } from "@workspace/db";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requireAuth } from "../middlewares/requireAuth";
import { getSettings } from "../lib/settings";

const router: IRouter = Router();

const commentInputSchema = z.object({
  name: z.string().min(1).max(80),
  email: z.string().max(200).optional().nullable(),
  body: z.string().min(1).max(2000),
});

const commentStatusSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
});

const requestInputSchema = z.object({
  title: z.string().min(1).max(200),
  artist: z.string().min(1).max(200),
  note: z.string().max(1000).optional().nullable(),
  name: z.string().max(80).optional().nullable(),
  email: z.string().max(200).optional().nullable(),
});

const requestStatusSchema = z.object({
  status: z.enum(["pending", "in_progress", "fulfilled", "rejected"]),
});

router.get("/comments", requireAuth, async (req, res) => {
  const status = (req.query.status as string) || "all";
  const limit = Math.min(Number(req.query.limit) || 50, 200);

  const where = status === "all" ? undefined : eq(commentsTable.status, status as "pending" | "approved" | "rejected");
  const rows = await db
    .select({
      id: commentsTable.id,
      songId: commentsTable.songId,
      name: commentsTable.name,
      email: commentsTable.email,
      body: commentsTable.body,
      status: commentsTable.status,
      createdAt: commentsTable.createdAt,
      songTitle: songsTable.title,
      songSlug: songsTable.slug,
    })
    .from(commentsTable)
    .leftJoin(songsTable, eq(commentsTable.songId, songsTable.id))
    .where(where)
    .orderBy(desc(commentsTable.createdAt))
    .limit(limit);

  res.json(
    rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

router.get("/songs/:id/comments", async (req, res) => {
  const id = req.params.id as string;
  const rows = await db
    .select()
    .from(commentsTable)
    .where(and(eq(commentsTable.songId, id), eq(commentsTable.status, "approved")))
    .orderBy(desc(commentsTable.createdAt))
    .limit(200);

  res.json(rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })));
});

router.post("/songs/:id/comments", async (req, res) => {
  const id = req.params.id as string;
  const parsed = commentInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Input tidak valid", details: parsed.error.flatten() });
    return;
  }

  const [song] = await db
    .select({ id: songsTable.id })
    .from(songsTable)
    .where(eq(songsTable.id, id))
    .limit(1);
  if (!song) {
    res.status(404).json({ error: "Lagu tidak ditemukan" });
    return;
  }

  const [created] = await db
    .insert(commentsTable)
    .values({
      songId: id,
      name: parsed.data.name.trim(),
      email: parsed.data.email?.trim() || null,
      body: parsed.data.body.trim(),
      status: "approved",
    })
    .returning();

  res.status(201).json({ ...created!, createdAt: created!.createdAt.toISOString() });
});

router.patch("/comments/:id", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  const parsed = commentStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Input tidak valid" });
    return;
  }

  const [updated] = await db
    .update(commentsTable)
    .set({ status: parsed.data.status })
    .where(eq(commentsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Komentar tidak ditemukan" });
    return;
  }
  res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
});

router.delete("/comments/:id", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  await db.delete(commentsTable).where(eq(commentsTable.id, id));
  res.status(204).end();
});

router.get("/song-requests", requireAuth, async (req, res) => {
  const status = (req.query.status as string) || "all";
  const where =
    status === "all"
      ? undefined
      : eq(
          songRequestsTable.status,
          status as "pending" | "in_progress" | "fulfilled" | "rejected",
        );

  const rows = await db
    .select()
    .from(songRequestsTable)
    .where(where)
    .orderBy(desc(songRequestsTable.createdAt))
    .limit(500);

  res.json(
    rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  );
});

router.post("/song-requests", async (req, res) => {
  const parsed = requestInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Input tidak valid", details: parsed.error.flatten() });
    return;
  }

  const [created] = await db
    .insert(songRequestsTable)
    .values({
      title: parsed.data.title.trim(),
      artist: parsed.data.artist.trim(),
      note: parsed.data.note?.trim() || null,
      name: parsed.data.name?.trim() || null,
      email: parsed.data.email?.trim() || null,
      status: "pending",
    })
    .returning();

  res.status(201).json({
    ...created,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  });
});

router.patch("/song-requests/:id", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  const parsed = requestStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Input tidak valid" });
    return;
  }

  const [updated] = await db
    .update(songRequestsTable)
    .set({ status: parsed.data.status, updatedAt: sql`now()` })
    .where(eq(songRequestsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Permintaan tidak ditemukan" });
    return;
  }
  res.json({
    ...updated,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });
});

router.delete("/song-requests/:id", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  await db.delete(songRequestsTable).where(eq(songRequestsTable.id, id));
  res.status(204).end();
});

const dmcaInputSchema = z.object({
  songSlug: z.string().max(250).optional().nullable(),
  songTitle: z.string().max(250).optional().nullable(),
  songArtist: z.string().max(250).optional().nullable(),
  reporterName: z.string().min(1).max(200),
  reporterEmail: z.string().min(3).max(200),
  reporterRole: z.string().max(200).optional().nullable(),
  rightsHolder: z.string().max(200).optional().nullable(),
  originalUrl: z.string().max(1000).optional().nullable(),
  description: z.string().min(10).max(4000),
  swornStatement: z.boolean(),
});

const dmcaStatusSchema = z.object({
  status: z.enum(["pending", "in_review", "removed", "rejected"]),
  adminNote: z.string().max(2000).optional().nullable(),
});

function serializeDmca(r: typeof dmcaReportsTable.$inferSelect) {
  return {
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

router.get("/dmca-reports", requireAuth, async (req, res) => {
  const status = (req.query.status as string) || "all";
  const where =
    status === "all"
      ? undefined
      : eq(
          dmcaReportsTable.status,
          status as "pending" | "in_review" | "removed" | "rejected",
        );

  const rows = await db
    .select()
    .from(dmcaReportsTable)
    .where(where)
    .orderBy(desc(dmcaReportsTable.createdAt))
    .limit(500);

  res.json(rows.map(serializeDmca));
});

router.post("/dmca-reports", async (req, res) => {
  const parsed = dmcaInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Input tidak valid", details: parsed.error.flatten() });
    return;
  }
  if (!parsed.data.swornStatement) {
    res.status(400).json({ error: "Anda harus mencentang pernyataan di bawah sumpah" });
    return;
  }

  let songId: string | null = null;
  let songTitle = parsed.data.songTitle?.trim() || null;
  let songArtist = parsed.data.songArtist?.trim() || null;
  if (parsed.data.songSlug) {
    const [song] = await db
      .select({ id: songsTable.id, title: songsTable.title, artist: songsTable.artist })
      .from(songsTable)
      .where(eq(songsTable.slug, parsed.data.songSlug.trim()))
      .limit(1);
    if (song) {
      songId = song.id;
      songTitle = songTitle ?? song.title;
      songArtist = songArtist ?? song.artist;
    }
  }

  const [created] = await db
    .insert(dmcaReportsTable)
    .values({
      songId,
      songSlug: parsed.data.songSlug?.trim() || null,
      songTitle,
      songArtist,
      reporterName: parsed.data.reporterName.trim(),
      reporterEmail: parsed.data.reporterEmail.trim(),
      reporterRole: parsed.data.reporterRole?.trim() || null,
      rightsHolder: parsed.data.rightsHolder?.trim() || null,
      originalUrl: parsed.data.originalUrl?.trim() || null,
      description: parsed.data.description.trim(),
      swornStatement: "agreed",
      status: "pending",
    })
    .returning();

  res.status(201).json(serializeDmca(created!));
});

router.patch("/dmca-reports/:id", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  const parsed = dmcaStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Input tidak valid" });
    return;
  }

  const [existing] = await db
    .select()
    .from(dmcaReportsTable)
    .where(eq(dmcaReportsTable.id, id))
    .limit(1);
  if (!existing) {
    res.status(404).json({ error: "Laporan tidak ditemukan" });
    return;
  }

  const [updated] = await db
    .update(dmcaReportsTable)
    .set({
      status: parsed.data.status,
      adminNote: parsed.data.adminNote?.trim() ?? existing.adminNote,
      updatedAt: sql`now()`,
    })
    .where(eq(dmcaReportsTable.id, id))
    .returning();

  // Side-effect: when marking as 'removed', flag the linked song as license_status=removed
  if (parsed.data.status === "removed" && existing.songId) {
    const settings = await getSettings();
    await db
      .update(songsTable)
      .set({
        licenseStatus: "removed",
        ...(settings.safety.autoTakedownOnRemoved ? { status: "draft" as const } : {}),
        updatedAt: new Date(),
      })
      .where(eq(songsTable.id, existing.songId));
  }

  res.json(serializeDmca(updated!));
});

router.delete("/dmca-reports/:id", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  await db.delete(dmcaReportsTable).where(eq(dmcaReportsTable.id, id));
  res.status(204).end();
});

export default router;
