import { pgTable, text, integer, timestamp, jsonb, uuid, index } from "drizzle-orm/pg-core";

export const songsTable = pgTable(
  "songs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    artist: text("artist").notNull(),
    artistSlug: text("artist_slug").notNull(),
    year: integer("year"),
    genre: text("genre"),
    lyrics: text("lyrics").notNull(),
    meaning: text("meaning"),
    facts: jsonb("facts").$type<string[]>().notNull().default([]),
    coverImage: text("cover_image"),
    coverAlt: text("cover_alt"),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    focusKeyword: text("focus_keyword"),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    language: text("language").notNull().default("id"),
    licenseSource: text("license_source").notNull().default("unknown"),
    licenseStatus: text("license_status", {
      enum: ["verified", "unverified", "licensed", "removed"],
    })
      .notNull()
      .default("unverified"),
    licenseSourceUrl: text("license_source_url"),
    licenseNote: text("license_note"),
    status: text("status", { enum: ["draft", "published", "scheduled"] })
      .notNull()
      .default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    views: integer("views").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    artistIdx: index("songs_artist_idx").on(t.artistSlug),
    statusIdx: index("songs_status_idx").on(t.status),
    languageIdx: index("songs_language_idx").on(t.language),
    publishedAtIdx: index("songs_published_at_idx").on(t.publishedAt),
    createdAtIdx: index("songs_created_at_idx").on(t.createdAt),
    viewsIdx: index("songs_views_idx").on(t.views),
    genreIdx: index("songs_genre_idx").on(t.genre),
  }),
);

export type Song = typeof songsTable.$inferSelect;
export type InsertSong = typeof songsTable.$inferInsert;
