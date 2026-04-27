import * as cheerio from "cheerio";

export type LyricsFetchResult = {
  found: boolean;
  source: string;
  lyrics: string;
  title: string | null;
  artist: string | null;
};

const NOT_FOUND: LyricsFetchResult = {
  found: false,
  source: "none",
  lyrics: "",
  title: null,
  artist: null,
};

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function fetchFromGenius(title: string, artist: string, apiKey: string): Promise<LyricsFetchResult> {
  const q = encodeURIComponent(`${title} ${artist}`);
  const searchUrl = `https://api.genius.com/search?q=${q}`;
  const searchRes = await fetchWithTimeout(searchUrl, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!searchRes.ok) return NOT_FOUND;

  const searchJson = (await searchRes.json()) as {
    response?: { hits?: Array<{ result?: { path?: string; title?: string; primary_artist?: { name?: string } } }> };
  };
  const hits = searchJson?.response?.hits ?? [];
  if (hits.length === 0) return NOT_FOUND;

  const firstHit = hits[0]?.result;
  if (!firstHit?.path) return NOT_FOUND;

  const songUrl = `https://genius.com${firstHit.path}`;
  const pageRes = await fetchWithTimeout(songUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; LirikCMS/1.0)" },
  });
  if (!pageRes.ok) return NOT_FOUND;

  const html = await pageRes.text();
  const $ = cheerio.load(html);

  const lyricsChunks: string[] = [];
  $('[class*="Lyrics__Container"]').each((_, el) => {
    $(el).find("br").replaceWith("\n");
    const text = $(el).text().trim();
    if (text) lyricsChunks.push(text);
  });

  if (lyricsChunks.length === 0) return NOT_FOUND;

  const rawLyrics = lyricsChunks.join("\n\n");
  const lyrics = rawToHtml(rawLyrics);

  return {
    found: true,
    source: "Genius",
    lyrics,
    title: firstHit.title ?? title,
    artist: firstHit.primary_artist?.name ?? artist,
  };
}

async function fetchFromMusixmatch(title: string, artist: string, apiKey: string): Promise<LyricsFetchResult> {
  const params = new URLSearchParams({
    q_track: title,
    q_artist: artist,
    apikey: apiKey,
    format: "json",
  });
  const url = `https://api.musixmatch.com/ws/1.1/matcher.lyrics.get?${params}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) return NOT_FOUND;

  const json = (await res.json()) as {
    message?: {
      header?: { status_code?: number };
      body?: { lyrics?: { lyrics_body?: string; lyrics_copyright?: string } };
    };
  };

  const statusCode = json?.message?.header?.status_code;
  if (statusCode !== 200) return NOT_FOUND;

  const lyricsBody = json?.message?.body?.lyrics?.lyrics_body;
  if (!lyricsBody) return NOT_FOUND;

  const cleanedLyrics = lyricsBody
    .replace(/\*{3}.*?\*{3}/g, "")
    .trim();
  if (!cleanedLyrics) return NOT_FOUND;

  return {
    found: true,
    source: "Musixmatch",
    lyrics: rawToHtml(cleanedLyrics),
    title,
    artist,
  };
}

async function fetchFromLyricsOvh(title: string, artist: string): Promise<LyricsFetchResult> {
  const safeArtist = encodeURIComponent(artist);
  const safeTitle = encodeURIComponent(title);
  const url = `https://api.lyrics.ovh/v1/${safeArtist}/${safeTitle}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) return NOT_FOUND;

  const json = (await res.json()) as { lyrics?: string; error?: string };
  if (json.error || !json.lyrics) return NOT_FOUND;

  return {
    found: true,
    source: "lyrics.ovh",
    lyrics: rawToHtml(json.lyrics.trim()),
    title,
    artist,
  };
}

function rawToHtml(raw: string): string {
  const paras = raw
    .split(/\n{2,}/)
    .map((para) => {
      const lines = para
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
        .join("<br>");
      return lines ? `<p>${lines}</p>` : "";
    })
    .filter(Boolean);
  return paras.join("\n");
}

export async function fetchLyrics(
  title: string,
  artist: string,
  config: { geniusApiKey?: string; musixmatchApiKey?: string },
): Promise<LyricsFetchResult> {
  if (config.geniusApiKey) {
    try {
      const result = await fetchFromGenius(title, artist, config.geniusApiKey);
      if (result.found) return result;
    } catch {
    }
  }

  if (config.musixmatchApiKey) {
    try {
      const result = await fetchFromMusixmatch(title, artist, config.musixmatchApiKey);
      if (result.found) return result;
    } catch {
    }
  }

  try {
    const result = await fetchFromLyricsOvh(title, artist);
    if (result.found) return result;
  } catch {
  }

  return NOT_FOUND;
}
