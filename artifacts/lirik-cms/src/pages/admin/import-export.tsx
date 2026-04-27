import { useRef, useState } from "react";
import {
  listSongs,
  createSong,
  getListSongsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download, Upload, FileSpreadsheet, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toCsv, downloadCsv, parseCsv, type CsvRow } from "@/lib/csv";
import { useToast } from "@/hooks/use-toast";

const CSV_COLUMNS = [
  "title",
  "artist",
  "year",
  "genre",
  "language",
  "status",
  "tags",
  "lyrics",
  "meaning",
  "facts",
  "metaTitle",
  "metaDescription",
  "focusKeyword",
  "coverImage",
  "coverAlt",
] as const;

type ImportRow = CsvRow & {
  _status?: "pending" | "ok" | "error";
  _message?: string;
};

export default function ImportExport() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const [rows, setRows] = useState<ImportRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importDone, setImportDone] = useState(false);

  async function handleExport() {
    setExporting(true);
    setExportProgress(0);
    try {
      const all: any[] = [];
      let page = 1;
      const limit = 200;
      let total = Infinity;
      while (all.length < total) {
        const res: any = await listSongs({ page, limit, sort: "recent" });
        if (Array.isArray(res?.items)) {
          all.push(...res.items);
          total = res.total ?? all.length;
          if (res.items.length === 0) break;
        } else {
          break;
        }
        setExportProgress(Math.min(99, Math.round((all.length / Math.max(total, 1)) * 100)));
        page++;
        if (page > 100) break;
      }

      const data = all.map((s: any) => ({
        title: s.title,
        artist: s.artist,
        year: s.year ?? "",
        genre: s.genre ?? "",
        language: s.language ?? "id",
        status: s.status ?? "draft",
        tags: Array.isArray(s.tags) ? s.tags.join("|") : "",
        lyrics: s.lyrics ?? "",
        meaning: s.meaning ?? "",
        facts: Array.isArray(s.facts) ? s.facts.join("|") : "",
        metaTitle: s.metaTitle ?? "",
        metaDescription: s.metaDescription ?? "",
        focusKeyword: s.focusKeyword ?? "",
        coverImage: s.coverImage ?? "",
        coverAlt: s.coverAlt ?? "",
      }));

      const csv = toCsv(data, [...CSV_COLUMNS]);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadCsv(`lirik-cms-songs-${stamp}.csv`, csv);
      setExportProgress(100);
      toast({ title: `Berhasil ekspor ${data.length} lagu` });
    } catch (err) {
      console.error(err);
      toast({ title: "Gagal ekspor", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const parsed = parseCsv(text);
      if (parsed.length === 0) {
        toast({ title: "CSV kosong atau tidak valid", variant: "destructive" });
        return;
      }
      const valid = parsed.filter((r) => r.title && r.artist);
      const skipped = parsed.length - valid.length;
      setRows(valid.map((r) => ({ ...r, _status: "pending" as const })));
      setImportDone(false);
      setImportProgress(0);
      toast({
        title: `Pratinjau ${valid.length} baris siap diimpor` +
          (skipped > 0 ? ` (${skipped} dilewati: title/artist kosong)` : ""),
      });
    };
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  }

  async function handleImport() {
    if (rows.length === 0) return;
    setImporting(true);
    setImportProgress(0);

    const updated = [...rows];
    for (let i = 0; i < updated.length; i++) {
      const r = updated[i];
      try {
        const tags = r.tags ? r.tags.split("|").map((t) => t.trim()).filter(Boolean) : [];
        const facts = r.facts ? r.facts.split("|").map((t) => t.trim()).filter(Boolean) : [];
        const yearNum = r.year ? Number(r.year) : undefined;
        const status = (r.status as "draft" | "published" | "scheduled") || "draft";

        await createSong({
          title: r.title,
          artist: r.artist,
          year: yearNum && !Number.isNaN(yearNum) ? yearNum : null,
          genre: r.genre || null,
          language: r.language || "id",
          status,
          tags,
          lyrics: r.lyrics || "",
          meaning: r.meaning || null,
          facts,
          metaTitle: r.metaTitle || null,
          metaDescription: r.metaDescription || null,
          focusKeyword: r.focusKeyword || null,
          coverImage: r.coverImage || null,
          coverAlt: r.coverAlt || null,
        } as any);

        updated[i] = { ...r, _status: "ok", _message: "Berhasil" };
      } catch (err: any) {
        updated[i] = {
          ...r,
          _status: "error",
          _message: err?.message ? String(err.message).slice(0, 200) : "Gagal",
        };
      }
      setRows([...updated]);
      setImportProgress(Math.round(((i + 1) / updated.length) * 100));
    }

    setImporting(false);
    setImportDone(true);
    qc.invalidateQueries({ queryKey: getListSongsQueryKey() });
    const ok = updated.filter((r) => r._status === "ok").length;
    toast({ title: `Selesai. ${ok}/${updated.length} berhasil diimpor.` });
  }

  return (
    <AdminLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Ekspor / Impor CSV</h1>
          <p className="text-muted-foreground">
            Cadangkan atau pindahkan koleksi lagu menggunakan berkas CSV.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="w-5 h-5 text-primary" /> Ekspor CSV
              </CardTitle>
              <CardDescription>
                Unduh seluruh koleksi lagu dalam berkas CSV.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button onClick={handleExport} disabled={exporting} className="w-full">
                {exporting ? "Mengekspor..." : "Unduh CSV"}
              </Button>
              {exporting && <Progress value={exportProgress} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-primary" /> Impor CSV
              </CardTitle>
              <CardDescription>
                Pilih berkas CSV. Kolom wajib: <code>title</code>, <code>artist</code>.
                Tag dan fakta dipisah dengan <code>|</code>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileSelected}
                className="hidden"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="w-full"
                disabled={importing}
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" /> Pilih Berkas CSV
              </Button>
            </CardContent>
          </Card>
        </div>

        {rows.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <CardTitle>Pratinjau Impor ({rows.length} baris)</CardTitle>
                  <CardDescription>
                    Periksa data sebelum mengimpor. Setiap baris akan menjadi lagu baru.
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setRows([]);
                      setImportDone(false);
                      setImportProgress(0);
                    }}
                    disabled={importing}
                  >
                    Batal
                  </Button>
                  <Button onClick={handleImport} disabled={importing || importDone}>
                    {importing
                      ? "Mengimpor..."
                      : importDone
                        ? "Selesai"
                        : `Impor ${rows.length} Lagu`}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {(importing || importDone) && <Progress value={importProgress} />}
              <div className="border rounded-lg overflow-x-auto max-h-[480px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Judul</TableHead>
                      <TableHead>Artis</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Tahun</TableHead>
                      <TableHead>Hasil</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                        <TableCell className="font-medium">{r.title}</TableCell>
                        <TableCell>{r.artist}</TableCell>
                        <TableCell>{r.status || "draft"}</TableCell>
                        <TableCell>{r.year || "-"}</TableCell>
                        <TableCell>
                          {r._status === "ok" ? (
                            <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 gap-1">
                              <CheckCircle2 className="w-3 h-3" /> {r._message}
                            </Badge>
                          ) : r._status === "error" ? (
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="w-3 h-3" />{" "}
                              <span className="truncate max-w-[260px]">{r._message}</span>
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Menunggu</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
