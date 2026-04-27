import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useListSongs, useGetSettings } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { useSeo } from "@/hooks/use-seo";
import { siteName } from "@/lib/seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Music, PlayCircle, Search as SearchIcon } from "lucide-react";
import { Link } from "wouter";
import { formatRelativeTime } from "@/lib/format-date";

export default function Search() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);

  const { data: songsData, isLoading } = useListSongs({
    status: "published",
    search: query,
    limit: 20,
  });
  const { data: settings } = useGetSettings();

  useSeo({
    title: query
      ? `Hasil Pencarian "${query}"`
      : "Cari Lirik Lagu",
    siteName: siteName(settings),
    description: query
      ? `Menampilkan hasil pencarian lirik lagu untuk "${query}".`
      : "Cari lirik lagu favoritmu berdasarkan judul, nama artis, atau potongan lirik.",
    noindex: true,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const newQuery = formData.get("q")?.toString() || "";
    setQuery(newQuery);
    window.history.pushState({}, "", `/search?q=${encodeURIComponent(newQuery)}`);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") || "");
  }, [location]);

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <section className="bg-muted/30 rounded-3xl p-6 md:p-10 border text-center space-y-6">
          <h1 className="text-3xl font-bold font-serif italic">Pencarian Lirik</h1>
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto relative flex items-center group">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Cari lirik lagu, artis, atau potongan lirik..."
              className="w-full h-14 bg-background border-2 rounded-full pl-12 pr-32 text-base focus:border-primary outline-none shadow-sm transition-all focus:shadow-md"
            />
            <Button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full h-10 px-6">
              Cari
            </Button>
          </form>
        </section>

        <section>
          {query && (
            <h2 className="text-xl font-medium mb-6">
              Hasil pencarian untuk <span className="font-bold">"{query}"</span>
            </h2>
          )}

          {isLoading ? (
            <div className="grid gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-24 bg-muted/50 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : songsData?.items.length === 0 ? (
            <div className="text-center py-20 bg-muted/10 rounded-2xl border border-dashed">
              <SearchIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-bold mb-2">Tidak ada hasil</h3>
              <p className="text-muted-foreground">Maaf, kami tidak menemukan lirik untuk pencarian tersebut.</p>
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
    </PublicLayout>
  );
}