import { pgTable, text, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { songsTable } from "./songs";

export const songRequestsTable = pgTable(
  "song_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    artist: text("artist").notNull(),
    note: text("note"),
    name: text("name"),
    email: text("email"),
    status: text("status", { enum: ["pending", "in_progress", "fulfilled", "rejected"] })
      .notNull()
      .default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("song_requests_status_idx").on(t.status),
    createdIdx: index("song_requests_created_idx").on(t.createdAt),
  }),
);

export type SongRequest = typeof songRequestsTable.$inferSelect;
export type InsertSongRequest = typeof songRequestsTable.$inferInsert;

export const commentsTable = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    songId: uuid("song_id")
      .notNull()
      .references(() => songsTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email"),
    body: text("body").notNull(),
    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .notNull()
      .default("approved"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    songIdx: index("comments_song_idx").on(t.songId),
    statusIdx: index("comments_status_idx").on(t.status),
    createdIdx: index("comments_created_idx").on(t.createdAt),
  }),
);

export type Comment = typeof commentsTable.$inferSelect;
export type InsertComment = typeof commentsTable.$inferInsert;

export const dmcaReportsTable = pgTable(
  "dmca_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    songId: uuid("song_id").references(() => songsTable.id, { onDelete: "set null" }),
    songSlug: text("song_slug"),
    songTitle: text("song_title"),
    songArtist: text("song_artist"),
    reporterName: text("reporter_name").notNull(),
    reporterEmail: text("reporter_email").notNull(),
    reporterRole: text("reporter_role"),
    rightsHolder: text("rights_holder"),
    originalUrl: text("original_url"),
    description: text("description").notNull(),
    swornStatement: text("sworn_statement").notNull().default("false"),
    status: text("status", { enum: ["pending", "in_review", "removed", "rejected"] })
      .notNull()
      .default("pending"),
    adminNote: text("admin_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("dmca_reports_status_idx").on(t.status),
    songIdx: index("dmca_reports_song_idx").on(t.songId),
    createdIdx: index("dmca_reports_created_idx").on(t.createdAt),
  }),
);

export type DmcaReport = typeof dmcaReportsTable.$inferSelect;
export type InsertDmcaReport = typeof dmcaReportsTable.$inferInsert;
