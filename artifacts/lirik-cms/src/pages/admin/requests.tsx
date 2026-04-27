import { useState } from "react";
import {
  useListSongRequests,
  useUpdateSongRequestStatus,
  useDeleteSongRequest,
  getListSongRequestsQueryKey,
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
import { Trash2 } from "lucide-react";
import { formatRelativeTime } from "@/lib/format-date";

type Status = "all" | "pending" | "in_progress" | "fulfilled" | "rejected";

const STATUS_LABEL: Record<Exclude<Status, "all">, string> = {
  pending: "Menunggu",
  in_progress: "Diproses",
  fulfilled: "Selesai",
  rejected: "Ditolak",
};

const STATUS_VARIANT: Record<
  Exclude<Status, "all">,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "secondary",
  in_progress: "outline",
  fulfilled: "default",
  rejected: "destructive",
};

export default function AdminRequests() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>("all");
  const { data: requests, isLoading } = useListSongRequests({ status });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: getListSongRequestsQueryKey({ status }) });

  const update = useUpdateSongRequestStatus({ mutation: { onSuccess: invalidate } });
  const remove = useDeleteSongRequest({ mutation: { onSuccess: invalidate } });

  const setStat = (id: string, s: Exclude<Status, "all">) =>
    update.mutate({ id, data: { status: s } });

  return (
    <AdminLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Request Lagu</h1>
          <p className="text-muted-foreground">Daftar permintaan lirik dari pengunjung.</p>
        </div>

        <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
          <TabsList>
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger value="pending">Menunggu</TabsTrigger>
            <TabsTrigger value="in_progress">Diproses</TabsTrigger>
            <TabsTrigger value="fulfilled">Selesai</TabsTrigger>
            <TabsTrigger value="rejected">Ditolak</TabsTrigger>
          </TabsList>
        </Tabs>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Memuat...</p>
        ) : requests && requests.length > 0 ? (
          <ul className="space-y-3">
            {requests.map((r) => (
              <li key={r.id} className="p-4 rounded-xl border bg-card">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{r.title}</span>
                    <span className="text-muted-foreground">— {r.artist}</span>
                    <Badge variant={STATUS_VARIANT[r.status]}>
                      {STATUS_LABEL[r.status]}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatRelativeTime(r.createdAt)}
                  </span>
                </div>
                {r.note && (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap mb-2">
                    {r.note}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mb-3">
                  Dari: {r.name || "Anonim"}
                  {r.email ? ` (${r.email})` : ""}
                </p>
                <div className="flex flex-wrap gap-2">
                  {r.status !== "in_progress" && (
                    <Button size="sm" variant="outline" onClick={() => setStat(r.id, "in_progress")}>
                      Tandai Diproses
                    </Button>
                  )}
                  {r.status !== "fulfilled" && (
                    <Button size="sm" onClick={() => setStat(r.id, "fulfilled")}>
                      Tandai Selesai
                    </Button>
                  )}
                  {r.status !== "rejected" && (
                    <Button size="sm" variant="outline" onClick={() => setStat(r.id, "rejected")}>
                      Tolak
                    </Button>
                  )}
                  {r.status !== "pending" && (
                    <Button size="sm" variant="ghost" onClick={() => setStat(r.id, "pending")}>
                      Kembalikan ke Menunggu
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm("Hapus permintaan ini?")) remove.mutate({ id: r.id });
                    }}
                  >
                    <Trash2 className="w-4 h-4 mr-1" /> Hapus
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada permintaan.</p>
        )}
      </div>
    </AdminLayout>
  );
}
