import type { Song } from "@workspace/db";

export type SnippetOptions = {
  truncate: boolean;
  maxLines: number;
};

function truncateLyrics(html: string, maxLines: number): { html: string; truncated: boolean } {
  if (!html) return { html, truncated: false };
  const text = html
    .replace(/<br\s*\/?>(\s*)/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length <= maxLines) return { html, truncated: false };
  const snippet = lines.slice(0, maxLines).join("<br />");
  return { html: `<p>${snippet}</p>`, truncated: true };
}

export function toSongDto(s: Song, opts?: SnippetOptions) {
  const license = (s as unknown as {
    licenseSource?: string | null;
    licenseStatus?: string | null;
    licenseSourceUrl?: string | null;
    licenseNote?: string | null;
  }) ?? {};
  const licenseSource = (typeof license.licenseSource === "string" && license.licenseSource) || "unknown";
  const licenseStatus =
    license.licenseStatus === "verified" ||
    license.licenseStatus === "licensed" ||
    license.licenseStatus === "removed"
      ? license.licenseStatus
      : "unverified";

  let lyrics = s.lyrics;
  let lyricsTruncated = false;
  if (licenseStatus === "removed") {
    lyrics = "";
    lyricsTruncated = true;
  } else if (opts?.truncate) {
    const result = truncateLyrics(s.lyrics, opts.maxLines);
    lyrics = result.html;
    lyricsTruncated = result.truncated;
  }

  return {
    id: s.id,
    slug: s.slug,
    title: s.title,
    artist: s.artist,
    artistSlug: s.artistSlug,
    year: s.year,
    genre: s.genre,
    lyrics,
    meaning: s.meaning,
    facts: (s.facts ?? []) as string[],
    coverImage: s.coverImage,
    coverAlt: s.coverAlt,
    metaTitle: s.metaTitle,
    metaDescription: s.metaDescription,
    focusKeyword: s.focusKeyword,
    tags: (s.tags ?? []) as string[],
    language: s.language,
    licenseSource,
    licenseStatus,
    licenseSourceUrl: license.licenseSourceUrl ?? null,
    licenseNote: license.licenseNote ?? null,
    lyricsTruncated,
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
