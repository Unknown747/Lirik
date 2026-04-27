import { Link, useParams } from "wouter";
import {
  useListSongs,
  useListGenres,
  useListTags,
  useGetSettings,
} from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { useSeo } from "@/hooks/use-seo";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  pageUrl,
  siteName,
} from "@/lib/seo";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Music, PlayCircle, Tag as TagIcon, ListMusic } from "lucide-react";
import { formatRelativeTime } from "@/lib/format-date";

type Kind = "genre" | "tag";

function findTermName(items: { name: string; slug: string }[] | undefined, slug: string): string {
  return items?.find((t) => t.slug === slug)?.name ?? slug.replace(/-/g, " ");
}

function TaxonomyPage({ kind }: { kind: Kind }) {
  const params = useParams<{ slug: string }>();
  const slug = params.slug ?? "";

  const { data: terms } = kind === "genre" ? useListGenres() : useListTags();
  const termName = findTermName(terms, slug);

  const { data: songsData, isLoading } = useListSongs({
    status: "published",
    limit: 50,
    ...(kind === "genre" ? { genre: termName } : { tag: termName }),
  });
  const { data: settings } = useGetSettings();

  const heading = kind === "genre" ? "Genre" : "Tag";
  const Icon = kind === "genre" ? ListMusic : TagIcon;

  const total = songsData?.total ?? 0;
  const pagePath = `/${kind}/${slug}`;

  useSeo({
    title: `Lirik Lagu ${heading} ${termName}`,
    siteName: siteName(settings),
    description: `Kumpulan ${total} lirik lagu dengan ${heading.toLowerCase()} ${termName}. Lihat dan baca semua liriknya di sini.`,
    keywords: [termName, `${heading.toLowerCase()} ${termName}`, "lirik lagu"],
    jsonLd: [
      buildCollectionPageJsonLd({
        name: `Lirik Lagu ${heading} ${termName}`,
        description: `Daftar lagu dalam ${heading.toLowerCase()} ${termName}`,
        url: pageUrl(settings, pagePath),
        itemCount: total,
      }),
      buildBreadcrumbJsonLd([
        { name: "Beranda", url: pageUrl(settings, "/") },
        { name: heading, url: pageUrl(settings, "/") },
        { name: termName, url: pageUrl(settings, pagePath) },
      ]),
    ],
  });

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <section className="bg-muted/30 rounded-3xl p-6 md:p-10 border space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wider">
            <Icon className="h-4 w-4" />
            {heading}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-serif italic capitalize">
            {termName}
          </h1>
          <p className="text-muted-foreground">
            {total} lagu dalam {heading.toLowerCase()} ini.
          </p>
        </section>

        <section>
          {isLoading ? (
            <div className="grid gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-24 bg-muted/50 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : !songsData || songsData.items.length === 0 ? (
            <div className="text-center py-20 bg-muted/10 rounded-2xl border border-dashed">
              <Music className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-bold mb-2">Belum ada lagu</h3>
              <p className="text-muted-foreground">
                Belum ada lagu yang terkait dengan {heading.toLowerCase()} "{termName}".
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {songsData.items.map((song) => (
                <Link key={song.id} href={`/${song.slug}`}>
                  <Card className="hover-elevate transition-all cursor-pointer group border-muted/60 overflow-hidden">
                    <CardContent className="p-0 flex items-center h-24">
                      <div className="w-24 h-24 bg-muted shrink-0 relative overflow-hidden">
                        {song.coverImage ? (
                          <img
                            src={song.coverImage}
                            alt={song.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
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
                        <h3 className="font-bold text-lg truncate group-hover:text-primary transition-colors">
                          {song.title}
                        </h3>
                        <p className="text-muted-foreground text-sm truncate">{song.artist}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatRelativeTime(song.publishedAt || song.createdAt)}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>

        {terms && terms.length > 0 && (
          <section className="bg-muted/10 rounded-2xl border p-6">
            <h2 className="text-lg font-semibold mb-4">Jelajahi {heading} Lain</h2>
            <div className="flex flex-wrap gap-2">
              {terms
                .filter((t) => t.slug !== slug)
                .slice(0, 30)
                .map((t) => (
                  <Link key={t.slug} href={`/${kind}/${t.slug}`}>
                    <Badge
                      variant="secondary"
                      className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors text-sm py-1.5 px-3 capitalize"
                    >
                      {t.name}
                      <span className="ml-1.5 opacity-60 text-xs">{t.count}</span>
                    </Badge>
                  </Link>
                ))}
            </div>
          </section>
        )}
      </div>
    </PublicLayout>
  );
}

export function GenrePage() {
  return <TaxonomyPage kind="genre" />;
}

export function TagPage() {
  return <TaxonomyPage kind="tag" />;
}
