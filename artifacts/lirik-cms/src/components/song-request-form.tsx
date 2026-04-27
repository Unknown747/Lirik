import { useState } from "react";
import { useCreateSongRequest } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Props {
  trigger: React.ReactNode;
}

export function SongRequestForm({ trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = useCreateSongRequest({
    mutation: {
      onSuccess: () => {
        setDone(true);
        setError(null);
        setTitle("");
        setArtist("");
        setNote("");
        setName("");
        setEmail("");
      },
      onError: () => setError("Gagal mengirim permintaan. Coba lagi."),
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    create.mutate({
      data: {
        title: title.trim(),
        artist: artist.trim(),
        note: note.trim() || null,
        name: name.trim() || null,
        email: email.trim() || null,
      },
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setDone(false);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request Lirik Lagu</DialogTitle>
          <DialogDescription>
            Beri tahu kami lagu apa yang ingin kamu lihat liriknya. Tim kami akan menambahkannya
            secepatnya.
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-lg font-semibold">Terima kasih.</p>
            <p className="text-sm text-muted-foreground">
              Permintaanmu sudah masuk dan akan kami proses.
            </p>
            <Button onClick={() => setOpen(false)}>Tutup</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div>
              <Label htmlFor="req-title">Judul Lagu *</Label>
              <Input
                id="req-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={200}
                placeholder="Misal: Hampa"
              />
            </div>
            <div>
              <Label htmlFor="req-artist">Artis *</Label>
              <Input
                id="req-artist"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                required
                maxLength={200}
                placeholder="Misal: Ari Lasso"
              />
            </div>
            <div>
              <Label htmlFor="req-note">Catatan (opsional)</Label>
              <Textarea
                id="req-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Album, tahun rilis, atau info lain..."
              />
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="req-name">Nama (opsional)</Label>
                <Input
                  id="req-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                />
              </div>
              <div>
                <Label htmlFor="req-email">Email (opsional)</Label>
                <Input
                  id="req-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={200}
                />
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={create.isPending || !title.trim() || !artist.trim()}>
                {create.isPending ? "Mengirim..." : "Kirim Request"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
