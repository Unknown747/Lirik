import { useState } from "react";
import { Link } from "wouter";
import { useListSongs, useDeleteSong, getListSongsQueryKey } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit, Trash2, Eye, Music, AlertTriangle, FileSpreadsheet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/format-date";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function AdminSongs() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: songsData, isLoading } = useListSongs({
    search: search || undefined,
    status: statusFilter === "all" ? undefined : (statusFilter as any),
    page,
    limit: 20,
    sort: "recent"
  });

  const deleteSong = useDeleteSong();

  const handleDelete = async (id: string) => {
    try {
      await deleteSong.mutateAsync({ id });
      toast({ title: "Lagu berhasil dihapus" });
      queryClient.invalidateQueries({ queryKey: getListSongsQueryKey() });
    } catch (e) {
      toast({ title: "Gagal menghapus lagu", variant: "destructive" });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "published": return <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20">Diterbitkan</Badge>;
      case "draft": return <Badge className="bg-amber-500/10 text-amber-500 hover:bg-amber-500/20">Draft</Badge>;
      case "scheduled": return <Badge className="bg-purple-500/10 text-purple-500 hover:bg-purple-500/20">Terjadwal</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Manajemen Lagu</h1>
            <p className="text-muted-foreground mt-1">Kelola lirik lagu, edit, atau tambahkan lagu baru.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/admin/import-export" className="gap-2">
                <FileSpreadsheet className="h-4 w-4" /> Ekspor / Impor
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/songs/new" className="gap-2">
                <Plus className="h-4 w-4" /> Tambah Lagu
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-xl border">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Cari judul atau artis..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 bg-background"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setPage(1); }}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Semua Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="published">Diterbitkan</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="scheduled">Terjadwal</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-16">Cover</TableHead>
                <TableHead>Judul</TableHead>
                <TableHead>Artis</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tayangan</TableHead>
                <TableHead>Terakhir Diperbarui</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><div className="h-10 w-10 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-5 w-32 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-5 w-24 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-6 w-20 bg-muted rounded-full animate-pulse" /></TableCell>
                    <TableCell><div className="h-5 w-12 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-5 w-20 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="h-8 w-24 ml-auto bg-muted rounded animate-pulse" /></TableCell>
                  </TableRow>
                ))
              ) : songsData?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                    Tidak ada lagu ditemukan.
                  </TableCell>
                </TableRow>
              ) : (
                songsData?.items.map(song => (
                  <TableRow key={song.id} className="group">
                    <TableCell>
                      <div className="w-10 h-10 rounded bg-muted flex items-center justify-center overflow-hidden shrink-0">
                        {song.coverImage ? (
                          <img src={song.coverImage} alt={song.title} className="w-full h-full object-cover" />
                        ) : (
                          <Music className="h-4 w-4 text-muted-foreground opacity-50" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{song.title}</TableCell>
                    <TableCell className="text-muted-foreground">{song.artist}</TableCell>
                    <TableCell>{getStatusBadge(song.status)}</TableCell>
                    <TableCell className="text-muted-foreground">{song.views}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{formatRelativeTime(song.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity focus-within:opacity-100">
                        <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Lihat">
                          <Link href={`/${song.slug}`} target="_blank"><Eye className="h-4 w-4" /></Link>
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Edit">
                          <Link href={`/admin/songs/${song.id}/edit`}><Edit className="h-4 w-4 text-blue-500" /></Link>
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Hapus">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                                <AlertTriangle className="h-5 w-5" /> Hapus Lagu
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Apakah Anda yakin ingin menghapus lirik lagu "{song.title}"? Tindakan ini tidak dapat dibatalkan.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Batal</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => handleDelete(song.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Ya, Hapus
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          
          {/* Pagination Placeholder */}
          {songsData && songsData.total > (songsData.limit || 20) && (
            <div className="p-4 border-t flex justify-between items-center bg-muted/20">
              <span className="text-sm text-muted-foreground">
                Menampilkan {(page - 1) * songsData.limit + 1} - {Math.min(page * songsData.limit, songsData.total)} dari {songsData.total} lagu
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Sebelumnya</Button>
                <Button variant="outline" size="sm" disabled={page * songsData.limit >= songsData.total} onClick={() => setPage(p => p + 1)}>Selanjutnya</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}