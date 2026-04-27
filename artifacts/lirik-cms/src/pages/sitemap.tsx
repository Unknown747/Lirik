import { Link } from "wouter";
import { useGetSitemap, useGetSettings } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { formatRelativeTime } from "@/lib/format-date";
import { FileText, Music, Users } from "lucide-react";
import { useSeo } from "@/hooks/use-seo";
import { siteName } from "@/lib/seo";

export default function Sitemap() {
  const { data: sitemapData, isLoading } = useGetSitemap();
  const { data: settings } = useGetSettings();

  useSeo({
    title: "Peta Situs",
    siteName: siteName(settings),
    description:
      "Daftar semua halaman, lagu, dan artis yang tersedia di Lirik CMS. Jelajahi seluruh konten lewat peta situs ini.",
  });

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto py-12 space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-extrabold tracking-tight font-serif italic">Peta Situs (Sitemap)</h1>
          <p className="text-muted-foreground">
            Daftar semua halaman yang tersedia di situs ini.
          </p>
        </div>

        {isLoading ? (
          <div className="grid gap-4 mt-8">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-muted/50 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <section>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-b pb-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Halaman Utama
                </h2>
                <ul className="space-y-3">
                  <li>
                    <Link href="/" className="text-primary hover:underline font-medium">Beranda</Link>
                  </li>
                  <li>
                    <Link href="/search" className="text-primary hover:underline font-medium">Pencarian</Link>
                  </li>
                  <li>
                    <Link href="/about" className="text-primary hover:underline font-medium">Tentang Kami</Link>
                  </li>
                  <li>
                    <Link href="/privacy" className="text-primary hover:underline font-medium">Kebijakan Privasi</Link>
                  </li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-b pb-2">
                  <Users className="w-5 h-5 text-primary" />
                  Artis
                </h2>
                <ul className="space-y-3 max-h-96 overflow-y-auto pr-4">
                  {sitemapData?.filter(entry => entry.type === 'artist').map((entry) => (
                    <li key={entry.slug} className="flex justify-between items-center text-sm border-b border-muted/50 pb-2 last:border-0">
                      <Link href={`/artist/${entry.slug}`} className="text-foreground hover:text-primary hover:underline font-medium truncate pr-4">
                        {entry.slug.replace(/-/g, ' ')}
                      </Link>
                      <span className="text-muted-foreground text-xs shrink-0">{formatRelativeTime(entry.updatedAt)}</span>
                    </li>
                  ))}
                  {sitemapData?.filter(entry => entry.type === 'artist').length === 0 && (
                    <li className="text-muted-foreground text-sm">Belum ada data artis.</li>
                  )}
                </ul>
              </section>
            </div>

            <section>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2 border-b pb-2">
                <Music className="w-5 h-5 text-primary" />
                Lirik Lagu
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 max-h-[600px] overflow-y-auto pr-4">
                {sitemapData?.filter(entry => entry.type === 'song' || !entry.type).map((entry) => (
                  <div key={entry.slug} className="flex justify-between items-center text-sm border-b border-muted/50 pb-2 last:border-0">
                    <Link href={`/${entry.slug}`} className="text-foreground hover:text-primary hover:underline font-medium truncate pr-4">
                      {entry.slug.replace(/-/g, ' ')}
                    </Link>
                    <span className="text-muted-foreground text-xs shrink-0">{formatRelativeTime(entry.updatedAt)}</span>
                  </div>
                ))}
                {sitemapData?.filter(entry => entry.type === 'song' || !entry.type).length === 0 && (
                  <div className="text-muted-foreground text-sm col-span-full">Belum ada lagu diterbitkan.</div>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}