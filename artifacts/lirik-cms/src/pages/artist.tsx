import { useParams, Link } from "wouter";
import {
  useGetArtistDetail,
  useGetSettings,
} from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { useSeo } from "@/hooks/use-seo";
import {
  buildBreadcrumbJsonLd,
  buildMusicGroupJsonLd,
  pageUrl,
  siteName,
} from "@/lib/seo";
import { Card, CardContent } from "@/components/ui/card";
import { Music, PlayCircle, Users } from "lucide-react";
import { formatRelativeTime } from "@/lib/format-date";

export default function ArtistDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: artist, isLoading, error } = useGetArtistDetail(slug || "", {
    query: { enabled: !!slug, queryKey: ["getArtistDetail", slug] }
  });
  const { data: settings } = useGetSettings();

  const artistUrl = artist ? pageUrl(settings, `/artist/${slug}`) : undefined;

  useSeo({
    title: artist
      ? `Kumpulan Lirik Lagu ${artist.name} (${artist.songCount} lagu)`
      : "Artis",
    siteName: siteName(settings),
    description: artist
      ? `Daftar lengkap ${artist.songCount} lirik lagu ${artist.name}. Lihat lirik, makna, dan chord lagu-lagu populer ${artist.name} di sini.`
      : undefined,
    image: artist?.latestCover || undefined,
    type: "profile",
    keywords: artist
      ? [artist.name, `lirik ${artist.name}`, `lagu ${artist.name}`, "lirik lagu"]
      : undefined,
    jsonLd:
      artist && artistUrl
        ? [
            buildMusicGroupJsonLd(artist, artistUrl),
            buildBreadcrumbJsonLd([
              { name: "Beranda", url: pageUrl(settings, "/") },
              { name: "Artis", url: pageUrl(settings, "/search") },
              { name: artist.name, url: artistUrl },
            ]),
          ]
        : undefined,
  });

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="max-w-4xl mx-auto space-y-8 animate-pulse">
          <div className="h-48 bg-muted rounded-3xl" />
          <div className="grid gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-muted/50 rounded-xl" />
            ))}
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (error || !artist) {
    return (
      <PublicLayout>
        <div className="text-center py-20">
          <Users className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h1 className="text-2xl font-bold mb-2">Artis Tidak Ditemukan</h1>
          <p className="text-muted-foreground mb-6">Maaf, artis yang Anda cari tidak tersedia.</p>
          <Link href="/">
            <span className="text-primary hover:underline">Kembali ke Beranda</span>
          </Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Breadcrumb */}
        <nav className="flex text-sm text-muted-foreground" aria-label="Breadcrumb">
          <ol className="inline-flex items-center space-x-1 md:space-x-3">
            <li className="inline-flex items-center">
              <Link href="/" className="hover:text-primary transition-colors">Beranda</Link>
            </li>
            <li aria-current="page">
              <div className="flex items-center text-foreground font-medium">
                <span className="mx-2 text-muted-foreground">/</span>
                {artist.name}
              </div>
            </li>
          </ol>
        </nav>

        <section className="bg-muted/30 rounded-3xl p-8 md:p-12 border flex flex-col md:flex-row items-center gap-8">
          <div className="w-32 h-32 md:w-48 md:h-48 rounded-full overflow-hidden shrink-0 bg-background border-4 border-background shadow-xl">
            {artist.latestCover ? (
              <img src={artist.latestCover} alt={artist.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
                <Users className="w-16 h-16 opacity-50" />
              </div>
            )}
          </div>
          <div className="text-center md:text-left">
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight font-serif italic mb-4">{artist.name}</h1>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-muted-foreground">
              <span className="font-medium bg-background px-3 py-1 rounded-full border shadow-sm">
                {artist.songCount} Lagu
              </span>
              {artist.totalViews !== undefined && (
                <span className="font-medium bg-background px-3 py-1 rounded-full border shadow-sm">
                  {artist.totalViews.toLocaleString()} Tayangan
                </span>
              )}
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Music className="w-5 h-5 text-primary" />
            Semua Lagu ({artist.songCount})
          </h2>
          
          <div className="grid gap-4">
            {artist.songs.map((song) => (
              <Link key={song.id} href={`/${song.slug}`}>
                <Card className="hover-elevate transition-all cursor-pointer group border-muted/60 overflow-hidden">
                  <CardContent className="p-0 flex items-center h-24">
                    <div className="w-24 h-24 bg-muted shrink-0 relative overflow-hidden">
                      {song.coverImage ? (
                        <img src={song.coverImage} alt={song.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
                          <Music className="w-8 h-8 opacity-50" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <PlayCircle className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <div className="p-4 flex-1 min-w-0">
                      <h3 className="font-bold text-lg truncate group-hover:text-primary transition-colors">{song.title}</h3>
                      <p className="text-muted-foreground text-sm truncate">{song.artist}</p>
                      <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(song.publishedAt || song.createdAt)}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}