import { useState } from "react";
import { useAiGenerateLyrics, useCreateSong, useFetchLyricsFromSource } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Sparkles, CheckCircle2, XCircle, Upload, Search, Globe } from "lucide-react";

type Status = "pending" | "fetching" | "generating" | "saving" | "done" | "error";

type Item = {
  title: string;
  artist: string;
  status: Status;
  message?: string;
  slug?: string;
  source?: string;
};

type Mode = "ai" | "fetch_only" | "fetch_then_ai";

function parseLines(text: string): { title: string; artist: string }[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const sep = line.includes(" - ") ? " - " : line.includes(" — ") ? " — " : " | ";
      const parts = line.split(sep);
      const title = (parts[0] ?? "").trim();
      const artist = (parts.slice(1).join(sep) || "").trim();
      return { title, artist };
    })
    .filter((p) => p.title && p.artist);
}

export default function BulkImportPage() {
  const { toast } = useToast();
  const generateLyrics = useAiGenerateLyrics();
  const fetchLyricsSource = useFetchLyricsFromSource();
  const createSong = useCreateSong();

  const [mode, setMode] = useState<Mode>("ai");
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("id");
  const [defaultStatus, setDefaultStatus] = useState<"draft" | "published">("draft");
  const [items, setItems] = useState<Item[]>([]);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);

  const handleStart = async () => {
    const parsed = parseLines(text);
    if (parsed.length === 0) {
      toast({
        title: "Tidak ada baris valid",
        description: "Format setiap baris: Judul Lagu - Nama Artis",
        variant: "destructive",
      });
      return;
    }

    const initial: Item[] = parsed.map((p) => ({ ...p, status: "pending" }));
    setItems(initial);
    setCompleted(0);
    setRunning(true);

    let success = 0;
    let failed = 0;

    for (let i = 0; i < initial.length; i++) {
      const current = initial[i]!;

      try {
        if (mode === "ai") {
          setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, status: "generating" } : it)));

          const generated = await generateLyrics.mutateAsync({
            data: { title: current.title, artist: current.artist, language },
          });

          setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, status: "saving" } : it)));

          const created = await createSong.mutateAsync({
            data: {
              title: generated.title,
              artist: generated.artist,
              year: generated.year ?? undefined,
              lyrics: generated.lyrics,
              meaning: generated.meaning || undefined,
              facts: generated.facts || [],
              tags: generated.tags || [],
              metaTitle: generated.metaTitle || undefined,
              metaDescription: generated.metaDescription || undefined,
              focusKeyword: generated.focusKeyword || undefined,
              coverAlt: generated.coverAlt || undefined,
              language,
              status: defaultStatus,
            },
          });

          setItems((prev) =>
            prev.map((it, idx) => idx === i ? { ...it, status: "done", slug: created.slug, source: "AI" } : it),
          );
        } else if (mode === "fetch_only") {
          setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, status: "fetching" } : it)));

          const fetched = await fetchLyricsSource.mutateAsync({
            data: { title: current.title, artist: current.artist },
          });

          if (!fetched.found) {
            throw new Error("Lirik tidak ditemukan di semua sumber");
          }

          setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, status: "saving" } : it)));

          const created = await createSong.mutateAsync({
            data: {
              title: fetched.title || current.title,
              artist: fetched.artist || current.artist,
              lyrics: fetched.lyrics,
              language,
              status: defaultStatus,
            },
          });

          setItems((prev) =>
            prev.map((it, idx) =>
              idx === i ? { ...it, status: "done", slug: created.slug, source: fetched.source } : it,
            ),
          );
        } else {
          setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, status: "fetching" } : it)));

          const fetched = await fetchLyricsSource.mutateAsync({
            data: { title: current.title, artist: current.artist },
          });

          if (!fetched.found) {
            throw new Error("Lirik tidak ditemukan di semua sumber");
          }

          setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, status: "generating" } : it)));

          const generated = await generateLyrics.mutateAsync({
            data: {
              title: fetched.title || current.title,
              artist: fetched.artist || current.artist,
              language,
            },
          });

          setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, status: "saving" } : it)));

          const created = await createSong.mutateAsync({
            data: {
              title: fetched.title || generated.title,
              artist: fetched.artist || generated.artist,
              year: generated.year ?? undefined,
              lyrics: fetched.lyrics,
              meaning: generated.meaning || undefined,
              facts: generated.facts || [],
              tags: generated.tags || [],
              metaTitle: generated.metaTitle || undefined,
              metaDescription: generated.metaDescription || undefined,
              focusKeyword: generated.focusKeyword || undefined,
              coverAlt: generated.coverAlt || undefined,
              language,
              status: defaultStatus,
            },
          });

          setItems((prev) =>
            prev.map((it, idx) =>
              idx === i
                ? { ...it, status: "done", slug: created.slug, source: `${fetched.source} + AI` }
                : it,
            ),
          );
        }

        success += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Gagal memproses";
        setItems((prev) =>
          prev.map((it, idx) => (idx === i ? { ...it, status: "error", message: msg } : it)),
        );
        failed += 1;
      }

      setCompleted(i + 1);
    }

    setRunning(false);
    toast({
      title: "Impor massal selesai",
      description: `${success} berhasil, ${failed} gagal.`,
    });
  };

  const total = items.length;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl p-6 lg:p-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Impor Massal Otomatis</h1>
          <p className="text-muted-foreground mt-1">
            Tempel daftar lagu, sistem akan mengambil lirik dan membuat konten secara otomatis lalu menyimpannya.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Mode Pengambilan Lirik</CardTitle>
            <CardDescription>Pilih dari mana lirik akan diambil untuk setiap lagu.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="ai" disabled={running}>
                  <Sparkles className="h-4 w-4 mr-2" />
                  AI Generate
                </TabsTrigger>
                <TabsTrigger value="fetch_only" disabled={running}>
                  <Search className="h-4 w-4 mr-2" />
                  Sumber Eksternal
                </TabsTrigger>
                <TabsTrigger value="fetch_then_ai" disabled={running}>
                  <Globe className="h-4 w-4 mr-2" />
                  Eksternal + AI
                </TabsTrigger>
              </TabsList>
              <TabsContent value="ai" className="mt-3">
                <p className="text-sm text-muted-foreground">
                  AI membuat lirik, fakta, makna, dan SEO untuk setiap lagu dari awal. Cocok untuk lagu baru atau fiksi.
                </p>
              </TabsContent>
              <TabsContent value="fetch_only" className="mt-3">
                <p className="text-sm text-muted-foreground">
                  Mengambil lirik asli dari Genius, Musixmatch, atau sumber lainnya secara otomatis. Disimpan langsung tanpa metadata SEO.
                </p>
              </TabsContent>
              <TabsContent value="fetch_then_ai" className="mt-3">
                <p className="text-sm text-muted-foreground">
                  Mengambil lirik asli dari sumber eksternal, lalu AI melengkapi fakta, makna, dan SEO. Mode terlengkap.
                </p>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daftar Lagu</CardTitle>
            <CardDescription>
              Satu lagu per baris dengan format <code className="text-foreground">Judul - Artis</code>{" "}
              atau <code className="text-foreground">Judul | Artis</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Contoh:\nCinta Luar Biasa - Andmesh\nRaisa - Jatuh Hati\nMelodrama - Raisa`}
              rows={10}
              disabled={running}
              data-testid="textarea-bulk-list"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Bahasa</Label>
                <Select value={language} onValueChange={setLanguage} disabled={running}>
                  <SelectTrigger data-testid="select-bulk-language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="id">Bahasa Indonesia</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Status Default</Label>
                <Select
                  value={defaultStatus}
                  onValueChange={(v) => setDefaultStatus(v as "draft" | "published")}
                  disabled={running}
                >
                  <SelectTrigger data-testid="select-bulk-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Diterbitkan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                {parseLines(text).length} baris terdeteksi
              </p>
              <Button
                onClick={handleStart}
                disabled={running || parseLines(text).length === 0}
                className="gap-2"
                data-testid="button-start-bulk"
              >
                {running ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : mode === "ai" ? (
                  <Sparkles className="h-4 w-4" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                {running ? "Memproses..." : "Mulai Impor Massal"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {items.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Progres</CardTitle>
                  <CardDescription>
                    {completed} dari {total} selesai
                  </CardDescription>
                </div>
                <Badge variant={running ? "default" : "secondary"}>
                  {running ? "Berjalan" : "Selesai"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={progress} />

              <div className="space-y-2 max-h-[480px] overflow-y-auto">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between border rounded-md px-3 py-2 text-sm"
                    data-testid={`row-bulk-item-${idx}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StatusIcon status={item.status} />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{item.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{item.artist}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {item.source && item.status === "done" && (
                        <span className="text-xs text-muted-foreground">{item.source}</span>
                      )}
                      {item.status === "done" && item.slug && (
                        <a
                          href={`/${item.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          Lihat
                        </a>
                      )}
                      {item.status === "error" && (
                        <span className="text-xs text-destructive truncate max-w-[240px]">
                          {item.message}
                        </span>
                      )}
                      <StatusBadge status={item.status} />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Tips
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-1">
            <p>Setiap lagu diproses berurutan untuk menghormati batas API.</p>
            <p>Mode <strong>Sumber Eksternal</strong> butuh API key Genius atau Musixmatch di Pengaturan &gt; API Keys (atau pakai fallback gratis lyrics.ovh).</p>
            <p>Mode <strong>Eksternal + AI</strong> mengambil lirik asli lalu menambahkan metadata SEO, fakta, dan makna dengan AI.</p>
            <p>Gambar cover tidak otomatis dihasilkan di sini. Edit lagu untuk menambahkan cover.</p>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

function StatusIcon({ status }: { status: Status }) {
  if (status === "done") return <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0" />;
  if (status === "error") return <XCircle className="h-5 w-5 text-destructive flex-shrink-0" />;
  if (status === "fetching" || status === "generating" || status === "saving")
    return <Loader2 className="h-5 w-5 animate-spin text-primary flex-shrink-0" />;
  return <div className="h-5 w-5 rounded-full border border-muted-foreground/30 flex-shrink-0" />;
}

function StatusBadge({ status }: { status: Status }) {
  const map: Record<Status, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    pending: { label: "Menunggu", variant: "outline" },
    fetching: { label: "Mengambil", variant: "default" },
    generating: { label: "Generate", variant: "default" },
    saving: { label: "Menyimpan", variant: "default" },
    done: { label: "Selesai", variant: "secondary" },
    error: { label: "Gagal", variant: "destructive" },
  };
  const cfg = map[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
