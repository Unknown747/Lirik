import type { Song } from "@workspace/db";

export function toSongDto(s: Song) {
  return {
    id: s.id,
    slug: s.slug,
    title: s.title,
    artist: s.artist,
    artistSlug: s.artistSlug,
    year: s.year,
    genre: s.genre,
    lyrics: s.lyrics,
    meaning: s.meaning,
    facts: (s.facts ?? []) as string[],
    coverImage: s.coverImage,
    coverAlt: s.coverAlt,
    metaTitle: s.metaTitle,
    metaDescription: s.metaDescription,
    focusKeyword: s.focusKeyword,
    tags: (s.tags ?? []) as string[],
    language: s.language,
    status: s.status,
    publishedAt: s.publishedAt ? s.publishedAt.toISOString() : null,
    scheduledAt: s.scheduledAt ? s.scheduledAt.toISOString() : null,
    views: s.views,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

export function toSongSummary(s: Song) {
  return {
    id: s.id,
    slug: s.slug,
    title: s.title,
    artist: s.artist,
    artistSlug: s.artistSlug,
    year: s.year,
    genre: s.genre,
    coverImage: s.coverImage,
    status: s.status,
    language: s.language,
    publishedAt: s.publishedAt ? s.publishedAt.toISOString() : null,
    views: s.views,
    createdAt: s.createdAt.toISOString(),
  };
}
