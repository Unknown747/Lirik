import { useState } from "react";
import {
  useListDmcaReports,
  useUpdateDmcaReportStatus,
  useDeleteDmcaReport,
  getListDmcaReportsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Trash2, ExternalLink, Mail } from "lucide-react";
import { Link } from "wouter";
import { formatRelativeTime } from "@/lib/format-date";

type Status = "all" | "pending" | "in_review" | "removed" | "rejected";
type ActionStatus = Exclude<Status, "all">;

const STATUS_LABEL: Record<ActionStatus, string> = {
  pending: "Menunggu",
  in_review: "Ditinjau",
  removed: "Di-takedown",
  rejected: "Ditolak",
};

const STATUS_VARIANT: Record<
  ActionStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "secondary",
  in_review: "outline",
  removed: "destructive",
  rejected: "outline",
};

export default function AdminDmca() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>("pending");
  const { data: reports, isLoading } = useListDmcaReports({ status });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: getListDmcaReportsQueryKey({ status }) });

  const update = useUpdateDmcaReportStatus({ mutation: { onSuccess: invalidate } });
  const remove = useDeleteDmcaReport({ mutation: { onSuccess: invalidate } });

  const setStat = (id: string, s: ActionStatus) =>
    update.mutate({ id, data: { status: s } });

  return (
    <AdminLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Laporan DMCA</h1>
          <p className="text-muted-foreground">
            Kelola laporan pelanggaran hak cipta dari pengunjung. Menandai laporan sebagai
            <em> di-takedown</em> akan otomatis memperbarui status lisensi lagu terkait.
          </p>
        </div>

        <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
          <TabsList>
            <TabsTrigger value="pending">Menunggu</TabsTrigger>
            <TabsTrigger value="in_review">Ditinjau</TabsTrigger>
            <TabsTrigger value="removed">Di-takedown</TabsTrigger>
            <TabsTrigger value="rejected">Ditolak</TabsTrigger>
            <TabsTrigger value="all">Semua</TabsTrigger>
          </TabsList>
        </Tabs>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Memuat...</p>
        ) : reports && reports.length > 0 ? (
          <ul className="space-y-3">
            {reports.map((r) => (
              <li key={r.id} className="p-4 rounded-xl border bg-card">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">
                      {r.songTitle || "(Tanpa judul)"}
                    </span>
                    {r.songArtist && (
                      <span className="text-muted-foreground">— {r.songArtist}</span>
                    )}
                    <Badge variant={STATUS_VARIANT[r.status as ActionStatus]}>
                      {STATUS_LABEL[r.status as ActionStatus] ?? r.status}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatRelativeTime(r.createdAt)}
                  </span>
                </div>

                <div className="text-sm space-y-1 mb-3">
                  {r.songSlug && (
                    <p className="text-muted-foreground flex items-center gap-1.5">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <Link
                        href={`/${r.songSlug}`}
                        className="text-primary hover:underline underline-offset-4"
                      >
                        /{r.songSlug}
                      </Link>
                    </p>
                  )}
                  {r.originalUrl && (
                    <p className="text-muted-foreground break-all">
                      Karya asli:{" "}
                      <a
                        href={r.originalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline underline-offset-4"
                      >
                        {r.originalUrl}
                      </a>
                    </p>
                  )}
                  {r.rightsHolder && (
                    <p className="text-muted-foreground">
                      Pemilik hak: <strong>{r.rightsHolder}</strong>
                    </p>
                  )}
                </div>

                <div className="rounded-md bg-muted/40 border p-3 mb-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
                    Deskripsi
                  </p>
                  <p className="text-sm whitespace-pre-wrap">{r.description}</p>
                </div>

                <p className="text-xs text-muted-foreground mb-3 flex items-center gap-2 flex-wrap">
                  <span>
                    Dari: <strong>{r.reporterName}</strong>
                    {r.reporterRole ? ` (${r.reporterRole})` : ""}
                  </span>
                  <a
                    href={`mailto:${r.reporterEmail}`}
                    className="inline-flex items-center gap-1 text-primary hover:underline underline-offset-4"
                  >
                    <Mail className="w-3 h-3" />
                    {r.reporterEmail}
                  </a>
                </p>

                <div className="flex flex-wrap gap-2">
                  {r.status !== "in_review" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStat(r.id, "in_review")}
                    >
                      Tandai Ditinjau
                    </Button>
                  )}
                  {r.status !== "removed" && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        if (
                          confirm(
                            "Tandai sebagai di-takedown? Lisensi lagu terkait akan diset ke 'removed'.",
                          )
                        ) {
                          setStat(r.id, "removed");
                        }
                      }}
                    >
                      Setujui Takedown
                    </Button>
                  )}
                  {r.status !== "rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStat(r.id, "rejected")}
                    >
                      Tolak
                    </Button>
                  )}
                  {r.status !== "pending" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setStat(r.id, "pending")}
                    >
                      Kembalikan ke Menunggu
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm("Hapus laporan ini?")) remove.mutate({ id: r.id });
                    }}
                  >
                    <Trash2 className="w-4 h-4 mr-1" /> Hapus
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada laporan pada status ini.</p>
        )}
      </div>
    </AdminLayout>
  );
}
