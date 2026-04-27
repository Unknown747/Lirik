import { useState } from "react";
import { Link } from "wouter";
import {
  useListComments,
  useUpdateCommentStatus,
  useDeleteComment,
  getListCommentsQueryKey,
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
import { Trash2, Check, X, RotateCcw } from "lucide-react";
import { formatRelativeTime } from "@/lib/format-date";

type Status = "all" | "pending" | "approved" | "rejected";

export default function AdminComments() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>("all");

  const { data: comments, isLoading } = useListComments({ status, limit: 200 });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: getListCommentsQueryKey({ status, limit: 200 }) });

  const update = useUpdateCommentStatus({ mutation: { onSuccess: invalidate } });
  const remove = useDeleteComment({ mutation: { onSuccess: invalidate } });

  const setStat = (id: string, s: "pending" | "approved" | "rejected") =>
    update.mutate({ id, data: { status: s } });

  return (
    <AdminLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Komentar</h1>
          <p className="text-muted-foreground">Kelola komentar yang dikirim pengunjung.</p>
        </div>

        <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
          <TabsList>
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger value="pending">Menunggu</TabsTrigger>
            <TabsTrigger value="approved">Disetujui</TabsTrigger>
            <TabsTrigger value="rejected">Ditolak</TabsTrigger>
          </TabsList>
        </Tabs>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Memuat...</p>
        ) : comments && comments.length > 0 ? (
          <ul className="space-y-3">
            {comments.map((c) => (
              <li key={c.id} className="p-4 rounded-xl border bg-card">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{c.name}</span>
                    {c.email && (
                      <span className="text-xs text-muted-foreground">{c.email}</span>
                    )}
                    <Badge
                      variant={
                        c.status === "approved"
                          ? "default"
                          : c.status === "pending"
                            ? "secondary"
                            : "destructive"
                      }
                    >
                      {c.status === "approved"
                        ? "Disetujui"
                        : c.status === "pending"
                          ? "Menunggu"
                          : "Ditolak"}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatRelativeTime(c.createdAt)}
                  </span>
                </div>
                {c.songSlug && (
                  <p className="text-xs text-muted-foreground mb-2">
                    Untuk:{" "}
                    <Link href={`/${c.songSlug}`} className="text-primary hover:underline">
                      {c.songTitle ?? c.songSlug}
                    </Link>
                  </p>
                )}
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{c.body}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {c.status !== "approved" && (
                    <Button size="sm" onClick={() => setStat(c.id, "approved")}>
                      <Check className="w-4 h-4 mr-1" /> Setujui
                    </Button>
                  )}
                  {c.status !== "rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStat(c.id, "rejected")}
                    >
                      <X className="w-4 h-4 mr-1" /> Tolak
                    </Button>
                  )}
                  {c.status !== "pending" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setStat(c.id, "pending")}
                    >
                      <RotateCcw className="w-4 h-4 mr-1" /> Tandai Menunggu
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm("Hapus komentar ini?")) remove.mutate({ id: c.id });
                    }}
                  >
                    <Trash2 className="w-4 h-4 mr-1" /> Hapus
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada komentar.</p>
        )}
      </div>
    </AdminLayout>
  );
}
