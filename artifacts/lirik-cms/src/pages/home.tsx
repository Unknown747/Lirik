import { useState } from "react";
import { useLocation, Link } from "wouter";
import {
  useListSongs,
  useListArtists,
  useGetSettings,
} from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { useSeo } from "@/hooks/use-seo";
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  siteName,
} from "@/lib/seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Music, ArrowRight, PlayCircle, Star, Send } from "lucide-react";
import { formatRelativeTime } from "@/lib/format-date";
import { SongRequestForm } from "@/components/song-request-form";
import { AdSlot } from "@/components/ad-slot";

export default function Home() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: songsData, isLoading: isLoadingSongs } = useListSongs({
    status: "published",
    limit: 10,
    sort: "recent",
  });

  const { data: popularSongsData } = useListSongs({
    status: "published",
    limit: 6,
    sort: "popular",
  });

  const { data: artistsData } = useListArtists();
  const { data: settings } = useGetSettings();

  useSeo({
    title: "Lirik Lagu Indonesia & Mancanegara Terlengkap",
    siteName: siteName(settings),
    description:
      settings?.siteDescription ||
      "Jelajahi ribuan lirik lagu Indonesia dan mancanegara, lengkap dengan makna, fakta, dan chord. Cari lirik favoritmu di Lirik CMS.",
    keywords: [
      "lirik lagu",
      "lirik indonesia",
      "lirik lagu indonesia",
      "chord lagu",
      "makna lagu",
    ],
    type: "website",
    jsonLd: [
      buildWebSiteJsonLd(settings),
      buildOrganizationJsonLd(settings),
    ],
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="py-12 md:py-20 flex flex-col items-center text-center space-y-6">
        <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary mb-4">
          <Star className="w-3 h-3 mr-1 fill-primary" />
          Platform Lirik Lagu Terlengkap
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight font-serif italic text-foreground max-w-3xl">
          Temukan Makna di Balik <span className="text-primary not-italic">Lagu Favoritmu</span>
        </h1>
        <p className="text-muted-foreground text-lg md:text-xl max-w-2xl">
          Jelajahi ribuan lirik lagu Indonesia dan mancanegara. Pahami maknanya, ketahui faktanya, dan menyanyi bersama.
        </p>

        <form onSubmit={handleSearch} className="w-full max-w-2xl mt-8 relative flex items-center group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari lirik lagu, artis, atau potongan lirik..."
            className="w-full h-14 bg-background border-2 rounded-full pl-12 pr-32 text-base focus:border-primary outline-none shadow-sm transition-all focus:shadow-md"
          />
          <Button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full h-10 px-6">
            Cari
          </Button>
        </form>
      </section>

      <AdSlot name="home_after_hero" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12 py-8">
        {/* Left Column: Latest & Popular */}
        <div className="lg:col-span-2 space-y-12">
          {/* Latest Songs */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Music className="w-5 h-5 text-primary" />
                Lagu Terbaru
              </h2>
              <Button variant="ghost" asChild>
                <Link href="/search" className="gap-1">
                  Lihat Semua <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>

            {isLoadingSongs ? (
              <div className="grid gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-muted/50 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4">
                {songsData?.items.map((song) => (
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
            )}
          </section>
        </div>

        {/* Right Column: Popular & Artists */}
        <div className="space-y-12">
          {/* Popular Songs */}
          <section>
            <h2 className="text-xl font-bold mb-6 border-b pb-2">Lagu Terpopuler</h2>
            <div className="space-y-4">
              {popularSongsData?.items.map((song, index) => (
                <Link key={song.id} href={`/${song.slug}`} className="flex items-center gap-3 group">
                  <div className="w-8 text-center font-bold text-muted-foreground group-hover:text-primary transition-colors">
                    {index + 1}
                  </div>
                  <div className="w-12 h-12 rounded bg-muted overflow-hidden shrink-0">
                    {song.coverImage ? (
                      <img src={song.coverImage} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
                        <Music className="w-4 h-4 opacity-50" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">{song.title}</h4>
                    <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Request Box */}
          <section className="p-6 bg-primary/5 rounded-xl border border-primary/10">
            <h2 className="text-lg font-bold mb-2 flex items-center gap-2">
              <Send className="w-4 h-4 text-primary" />
              Request Lirik Lagu
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              Lagu favoritmu belum ada di sini? Kirim permintaan, kami akan tambahkan.
            </p>
            <SongRequestForm
              trigger={
                <Button className="w-full">Kirim Request</Button>
              }
            />
          </section>

          {/* Featured Artists */}
          <section>
            <h2 className="text-xl font-bold mb-6 border-b pb-2">Artis Populer</h2>
            <div className="flex flex-wrap gap-2">
              {artistsData?.slice(0, 10).map((artist) => (
                <Link key={artist.slug} href={`/artist/${artist.slug}`}>
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors">
                    {artist.name}
                  </span>
                </Link>
              ))}
              <Link href="/search">
                <span className="inline-flex items-center px-3 py-1.5 rounded-full border border-dashed border-primary text-primary text-sm font-medium hover:bg-primary/5 transition-colors">
                  Lihat Semua
                </span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}