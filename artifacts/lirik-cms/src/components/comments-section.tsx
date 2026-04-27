import { useState } from "react";
import {
  useListSongComments,
  useCreateSongComment,
  getListSongCommentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageCircle } from "lucide-react";
import { formatRelativeTime } from "@/lib/format-date";

interface Props {
  songId: string;
}

export function CommentsSection({ songId }: Props) {
  const qc = useQueryClient();
  const { data: comments, isLoading } = useListSongComments(songId, {
    query: { enabled: !!songId, queryKey: ["listSongComments", songId] },
  });

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const create = useCreateSongComment({
    mutation: {
      onSuccess: () => {
        setName("");
        setEmail("");
        setBody("");
        setError(null);
        qc.invalidateQueries({ queryKey: getListSongCommentsQueryKey(songId) });
      },
      onError: () => setError("Gagal mengirim komentar. Coba lagi."),
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !body.trim()) return;
    create.mutate({
      id: songId,
      data: { name: name.trim(), email: email.trim() || null, body: body.trim() },
    });
  };

  return (
    <section className="mt-12 border-t pt-12">
      <h2 className="text-2xl font-bold mb-6 font-serif italic flex items-center gap-2">
        <MessageCircle className="w-6 h-6 text-primary" />
        Komentar
      </h2>

      <form onSubmit={submit} className="space-y-3 mb-8 p-4 md:p-6 bg-muted/30 rounded-xl border">
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="cmt-name">Nama</Label>
            <Input
              id="cmt-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama kamu"
              required
              maxLength={80}
            />
          </div>
          <div>
            <Label htmlFor="cmt-email">Email (opsional)</Label>
            <Input
              id="cmt-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@contoh.com"
              maxLength={200}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="cmt-body">Komentar</Label>
          <Textarea
            id="cmt-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Tulis komentarmu di sini..."
            required
            rows={4}
            maxLength={2000}
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end">
          <Button type="submit" disabled={create.isPending || !name.trim() || !body.trim()}>
            {create.isPending ? "Mengirim..." : "Kirim Komentar"}
          </Button>
        </div>
      </form>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Memuat komentar...</p>
      ) : comments && comments.length > 0 ? (
        <ul className="space-y-4">
          {comments.map((c) => (
            <li key={c.id} className="p-4 rounded-xl border bg-card">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{c.name}</span>
                <span className="text-xs text-muted-foreground">
                  {formatRelativeTime(c.createdAt)}
                </span>
              </div>
              <p className="mt-2 text-sm whitespace-pre-wrap leading-relaxed text-muted-foreground">
                {c.body}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Jadilah yang pertama berkomentar.</p>
      )}
    </section>
  );
}
