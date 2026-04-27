type SiteSettings = {
  siteName?: string | null;
  siteUrl?: string | null;
} | null | undefined;

export function siteOrigin(settings: SiteSettings): string {
  const fromSettings = settings?.siteUrl?.replace(/\/$/, "");
  if (fromSettings && /^https?:\/\//.test(fromSettings)) return fromSettings;
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

export function siteName(settings: SiteSettings): string {
  return settings?.siteName || "Lirik CMS";
}

export function pageUrl(settings: SiteSettings, path: string): string {
  const origin = siteOrigin(settings);
  if (!origin) return path;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildBreadcrumbJsonLd(
  crumbs: Array<{ name: string; url: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}

export function buildOrganizationJsonLd(settings: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteName(settings),
    url: siteOrigin(settings),
  };
}

export function buildWebSiteJsonLd(settings: SiteSettings) {
  const url = siteOrigin(settings);
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName(settings),
    url,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${url}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildMusicGroupJsonLd(
  artist: {
    name: string;
    latestCover?: string | null;
    songCount?: number;
    totalViews?: number;
  },
  url: string,
) {
  const obj: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "MusicGroup",
    name: artist.name,
    url,
  };
  if (artist.latestCover) obj.image = artist.latestCover;
  return obj;
}

export function buildSongJsonLd(song: {
  title: string;
  artist: string;
  coverImage?: string | null;
  metaDescription?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  genre?: string | null;
}) {
  const obj: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "MusicComposition",
    name: song.title,
    composer: { "@type": "Person", name: song.artist },
    description:
      song.metaDescription || `Lirik lagu ${song.title} oleh ${song.artist}`,
    datePublished: song.publishedAt || song.createdAt,
  };
  if (song.coverImage) obj.image = song.coverImage;
  if (song.genre) obj.genre = song.genre;
  return obj;
}

export function buildCollectionPageJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  itemCount: number;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: opts.name,
    description: opts.description,
    url: opts.url,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: opts.itemCount,
    },
  };
}
