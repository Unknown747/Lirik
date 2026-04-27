import { useEffect } from "react";
import { useParams, Link } from "wouter";
import {
  useGetSongBySlug,
  useGetRelatedSongs,
  useTrackSongView,
  useGetSettings,
  useGetSongLinkMap,
} from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { useSeo } from "@/hooks/use-seo";
import {
  buildSongJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  pageUrl,
  siteName,
} from "@/lib/seo";
import { formatRelativeTime } from "@/lib/format-date";
import {
  Music,
  Share2,
  Calendar,
  Hash,
  Info,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CommentsSection } from "@/components/comments-section";
import { SongRequestForm } from "@/components/song-request-form";
import { LyricsWithChords } from "@/components/lyrics-with-chords";
import { AdSlot } from "@/components/ad-slot";

export default function SongDetail() {
  const { slug } = useParams<{ slug: string }>();

  const { data: song, isLoading, error } = useGetSongBySlug(slug || "");
  const { data: relatedSongs } = useGetRelatedSongs(song?.id || "", {
    query: { enabled: !!song?.id, queryKey: ["getRelatedSongs", song?.id] }
  });
  const { data: settings } = useGetSettings();
  const { data: linkMap } = useGetSongLinkMap({
    query: { staleTime: 5 * 60 * 1000, queryKey: ["getSongLinkMap"] }
  });

  const trackView = useTrackSongView();

  useEffect(() => {
    if (song?.id) {
      trackView.mutate({ id: song.id });
    }
  }, [song?.id]);

  useEffect(() => {
    if (!song?.coverImage) return;
    const existing = document.head.querySelector(`link[rel="preload"][data-song-cover]`);
    if (existing) existing.remove();
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = song.coverImage;
    link.setAttribute("data-song-cover", "true");
    link.setAttribute("fetchpriority", "high");
    document.head.appendChild(link);
    return () => { link.remove(); };
  }, [song?.coverImage]);

  const pageTitle = song
    ? `Lirik Lagu ${song.title} - ${song.artist}`
    : "Memuat...";
  const pageDescription =
    song?.metaDescription ||
    song?.meaning?.substring(0, 155) ||
    (song
      ? `Lirik dan makna lagu ${song.title} oleh ${song.artist}.`
      : undefined);

  const faqItems = song
    ? [
        ...(song.meaning
          ? [{ question: `Apa makna lagu ${song.title} oleh ${song.artist}?`, answer: song.meaning }]
          : []),
        ...(song.facts && song.facts.length > 0
          ? [{ question: `Apa fakta menarik tentang lagu ${song.title}?`, answer: song.facts.join(" ") }]
          : []),
        { question: `Siapa yang menyanyikan lagu ${song.title}?`, answer: `Lagu ${song.title} dinyanyikan oleh ${song.artist}.` },
      ]
    : [];

  const faqSchema = faqItems.length > 0 ? buildFaqJsonLd(faqItems) : null;

  const licenseStatus = (song as any)?.licenseStatus as
    | "verified"
    | "unverified"
    | "licensed"
    | "removed"
    | undefined;
  const safety = (settings as any)?.safety;
  const shouldNoindex =
    !!song &&
    (licenseStatus === "removed" ||
      (safety?.noindexUnverified !== false && licenseStatus === "unverified"));

  useSeo({
    title: pageTitle,
    siteName: siteName(settings),
    description: pageDescription,
    image: song?.coverImage || undefined,
    type: "article",
    noindex: shouldNoindex,
    keywords: song
      ? [song.title, song.artist, ...(song.tags || []), "lirik lagu", `lirik ${song.title}`, `lirik ${song.artist}`].filter(
          Boolean,
        ) as string[]
      : undefined,
    jsonLd:
      song && settings?.enableSchema !== false
        ? [
            buildSongJsonLd(song, settings),
            buildBreadcrumbJsonLd([
              { name: "Beranda", url: pageUrl(settings, "/") },
              {
                name: song.artist,
                url: pageUrl(settings, `/artist/${song.artistSlug}`),
              },
              {
                name: song.title,
                url: pageUrl(settings, `/${song.slug}`),
              },
            ]),
            ...(faqSchema ? [faqSchema] : []),
          ]
        : undefined,
  });

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="animate-pulse space-y-8 max-w-3xl mx-auto">
          <div className="h-64 bg-muted rounded-2xl w-full"></div>
          <div className="h-12 bg-muted rounded w-3/4"></div>
          <div className="h-6 bg-muted rounded w-1/4"></div>
          <div className="space-y-4 pt-8">
            <div className="h-4 bg-muted rounded w-full"></div>
            <div className="h-4 bg-muted rounded w-5/6"></div>
            <div className="h-4 bg-muted rounded w-4/6"></div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (error || !song) {
    return (
      <PublicLayout>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Music className="h-16 w-16 text-muted-foreground mb-4" />
          <h1 className="text-2xl font-bold mb-2">Lagu Tidak Ditemukan</h1>
          <p className="text-muted-foreground mb-6">Maaf, lirik lagu yang Anda cari tidak tersedia.</p>
          <Button asChild>
            <Link href="/">Kembali ke Beranda</Link>
          </Button>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
        {/* Main Content */}
        <article className="lg:col-span-2 space-y-8">
          {/* Breadcrumbs */}
          <nav className="flex text-sm text-muted-foreground" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-3">
              <li className="inline-flex items-center">
                <Link href="/" className="hover:text-primary transition-colors">Beranda</Link>
              </li>
              <li>
                <div className="flex items-center">
                  <span className="mx-2">/</span>
                  <Link href={`/artist/${song.artistSlug}`} className="hover:text-primary transition-colors">
                    {song.artist}
                  </Link>
                </div>
              </li>
              <li aria-current="page">
                <div className="flex items-center text-foreground font-medium">
                  <span className="mx-2 text-muted-foreground">/</span>
                  {song.title}
                </div>
              </li>
            </ol>
          </nav>

          {/* Header */}
          <header className="space-y-6">
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-muted relative">
              {song.coverImage ? (
                <img 
                  src={song.coverImage} 
                  alt={song.coverAlt || `Cover ${song.title}`} 
                  className="w-full h-full object-cover"
                  loading="eager"
                  fetchPriority="high"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-primary/20">
                  <Music className="w-24 h-24" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
              <div className="absolute bottom-0 left-0 p-6 text-white w-full">
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-2 font-serif italic">
                  Lirik Lagu {song.title} - {song.artist}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-white/80">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {song.year || "Tidak diketahui"}
                  </span>
                  {song.genre && (
                    <Link
                      href={`/genre/${song.genre.toLowerCase().replace(/\s+/g, "-")}`}
                      className="flex items-center gap-1 hover:text-white transition-colors"
                    >
                      <Hash className="w-4 h-4" />
                      {song.genre}
                    </Link>
                  )}
                  <span>
                    Dilihat {song.views} kali
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-b pb-4">
              <h2 className="text-xl md:text-2xl font-bold">
                {song.artist} - {song.title}
              </h2>
              
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="gap-2" onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: `Lirik Lagu ${song.title} - ${song.artist}`,
                      url: window.location.href
                    });
                  }
                }}>
                  <Share2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Bagikan</span>
                </Button>
              </div>
            </div>
          </header>

          <AdSlot name="song_top" />

          {/* Lyrics Content */}
          {licenseStatus === "removed" ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 md:p-8">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-semibold mb-1">Lirik tidak tersedia</h2>
                  <p className="text-sm text-muted-foreground">
                    Lirik lagu ini telah dihapus karena permintaan pemilik hak cipta.
                    Bila Anda merasa ini keliru, silakan hubungi kami melalui{" "}
                    <Link href="/dmca" className="text-primary underline underline-offset-4">
                      halaman DMCA
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <LyricsWithChords html={song.lyrics} />
              {(song as any).lyricsTruncated && (
                <div className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground flex items-start gap-3">
                  <ShieldAlert className="w-4 h-4 mt-0.5 text-amber-600 shrink-0" />
                  <div>
                    Hanya cuplikan singkat lirik yang ditampilkan karena lisensinya belum
                    diverifikasi. Hubungi kami via{" "}
                    <Link href="/dmca" className="text-primary underline underline-offset-4">
                      halaman DMCA
                    </Link>
                    {" "}jika Anda pemilik hak cipta.
                  </div>
                </div>
              )}
            </>
          )}

          <AdSlot name="song_after_lyrics" />

          {/* Tags */}
          {song.tags && song.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-6 border-t mt-8">
              {song.tags.map(tag => (
                <Link
                  key={tag}
                  href={`/tag/${tag.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <Badge variant="secondary" className="hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer">
                    #{tag}
                  </Badge>
                </Link>
              ))}
            </div>
          )}

          {/* Meaning */}
          {song.meaning && (
            <section className="bg-primary/5 rounded-2xl p-6 md:p-8 mt-12 border border-primary/10">
              <h2 className="text-2xl font-bold mb-4 font-serif italic flex items-center gap-2">
                <Info className="w-6 h-6 text-primary" />
                Makna Lagu
              </h2>
              <div className="prose dark:prose-invert max-w-none text-muted-foreground leading-relaxed">
                <p>{song.meaning}</p>
              </div>
            </section>
          )}

          {/* Facts */}
          {song.facts && song.facts.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-bold mb-6 font-serif italic">Fakta Singkat Lagu</h2>
              <ul className="space-y-3">
                {song.facts.map((fact, index) => (
                  <li key={index} className="flex gap-3 text-muted-foreground">
                    <span className="text-primary font-bold">•</span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <AdSlot name="song_bottom" />

          {/* Internal Links — Pencarian Terkait */}
          {linkMap && linkMap.length > 0 && (() => {
            const currentTags = new Set((song.tags || []).map(t => t.toLowerCase()));
            const related = linkMap
              .filter(s =>
                s.slug !== song.slug &&
                (
                  (s.genre && s.genre === song.genre) ||
                  (s.artistSlug === song.artistSlug) ||
                  (s.tags && s.tags.some(t => currentTags.has(t.toLowerCase())))
                )
              )
              .slice(0, 12);
            if (related.length === 0) return null;
            return (
              <section className="pt-8 border-t mt-8">
                <h3 className="text-lg font-bold mb-4">Pencarian Terkait</h3>
                <div className="flex flex-wrap gap-2">
                  {related.map(s => (
                    <Link
                      key={s.slug}
                      href={`/${s.slug}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm bg-muted hover:bg-primary/10 hover:text-primary transition-colors border border-muted-foreground/20"
                    >
                      <Music className="w-3 h-3 shrink-0" />
                      {s.title} - {s.artist}
                    </Link>
                  ))}
                </div>
              </section>
            );
          })()}

          <CommentsSection songId={song.id} />
        </article>

        {/* Sidebar */}
        <aside className="space-y-8">
          <div className="sticky top-24 space-y-8">
            <AdSlot name="song_sidebar" />
            <div>
            <h3 className="text-xl font-bold mb-6 border-b pb-2">Lagu Lain dari {song.artist}</h3>
            {relatedSongs && relatedSongs.length > 0 ? (
              <div className="space-y-4">
                {relatedSongs.map(related => (
                  <Link key={related.id} href={`/${related.slug}`} className="flex items-center gap-3 group">
                    <div className="w-16 h-16 rounded-md bg-muted overflow-hidden shrink-0">
                      {related.coverImage ? (
                        <img src={related.coverImage} alt={related.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
                          <Music className="w-6 h-6 opacity-50" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">{related.title}</h4>
                      <p className="text-xs text-muted-foreground truncate">{formatRelativeTime(related.publishedAt || related.createdAt)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Belum ada lagu lain dari artis ini.</p>
            )}

            <div className="mt-8 p-6 bg-muted/30 rounded-xl text-center border">
              <h4 className="font-semibold mb-2">Punya request lirik?</h4>
              <p className="text-sm text-muted-foreground mb-4">Beri tahu kami lagu apa yang ingin kamu nyanyikan selanjutnya.</p>
              <SongRequestForm
                trigger={
                  <Button variant="outline" className="w-full">
                    Kirim Request
                  </Button>
                }
              />
            </div>
            </div>
          </div>
        </aside>
      </div>
    </PublicLayout>
  );
}