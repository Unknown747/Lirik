import { useState } from "react";
import { useCreateDmcaReport, useGetSettings } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { useSeo } from "@/hooks/use-seo";
import { siteName } from "@/lib/seo";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldAlert, CheckCircle2 } from "lucide-react";

type FormState = {
  songSlug: string;
  songTitle: string;
  songArtist: string;
  reporterName: string;
  reporterEmail: string;
  reporterRole: string;
  rightsHolder: string;
  originalUrl: string;
  description: string;
  swornStatement: boolean;
};

const initialForm: FormState = {
  songSlug: "",
  songTitle: "",
  songArtist: "",
  reporterName: "",
  reporterEmail: "",
  reporterRole: "",
  rightsHolder: "",
  originalUrl: "",
  description: "",
  swornStatement: false,
};

export default function DmcaPage() {
  const { data: settings } = useGetSettings();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitted, setSubmitted] = useState(false);

  const safety = (settings as any)?.safety;
  const dmcaContactEmail: string | undefined = safety?.dmcaContactEmail;
  const dmcaContactName: string | undefined = safety?.dmcaContactName;

  useSeo({
    title: "DMCA / Pengaduan Hak Cipta",
    siteName: siteName(settings),
    description:
      "Ajukan permintaan penghapusan (takedown) untuk konten yang melanggar hak cipta Anda di situs ini.",
    noindex: true,
  });

  const create = useCreateDmcaReport({
    mutation: {
      onSuccess: () => {
        setSubmitted(true);
        setForm(initialForm);
        toast({
          title: "Laporan terkirim",
          description: "Tim kami akan meninjau dan menindaklanjuti laporan Anda.",
        });
      },
      onError: (err: any) => {
        toast({
          title: "Gagal mengirim laporan",
          description: err?.message || "Coba lagi beberapa saat.",
          variant: "destructive",
        });
      },
    },
  });

  const update = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.swornStatement) {
      toast({
        title: "Pernyataan diperlukan",
        description: "Anda harus menyetujui pernyataan tertulis di bawah sumpah.",
        variant: "destructive",
      });
      return;
    }
    if (form.description.trim().length < 10) {
      toast({
        title: "Deskripsi terlalu singkat",
        description: "Mohon jelaskan pelanggaran setidaknya 10 karakter.",
        variant: "destructive",
      });
      return;
    }
    create.mutate({
      data: {
        songSlug: form.songSlug.trim() || null,
        songTitle: form.songTitle.trim() || null,
        songArtist: form.songArtist.trim() || null,
        reporterName: form.reporterName.trim(),
        reporterEmail: form.reporterEmail.trim(),
        reporterRole: form.reporterRole.trim() || null,
        rightsHolder: form.rightsHolder.trim() || null,
        originalUrl: form.originalUrl.trim() || null,
        description: form.description.trim(),
        swornStatement: true,
      },
    });
  };

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto py-12 space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex justify-center items-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-2">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight font-serif italic">
            DMCA &amp; Pengaduan Hak Cipta
          </h1>
          <p className="text-lg text-muted-foreground">
            Jika Anda pemilik hak cipta dan menemukan konten Anda dimuat di situs ini tanpa izin,
            silakan ajukan permintaan penghapusan (takedown) melalui formulir di bawah.
          </p>
        </div>

        <Card className="border-none shadow-md">
          <CardContent className="p-6 md:p-8 space-y-2 text-sm text-muted-foreground">
            <p>
              Kami menanggapi laporan dengan serius dan biasanya meninjau setiap permintaan dalam
              waktu <strong>1–3 hari kerja</strong>. Permintaan palsu atau menyesatkan dapat
              dikenai sanksi hukum.
            </p>
            {(dmcaContactEmail || dmcaContactName) && (
              <p>
                Kontak DMCA:{" "}
                {dmcaContactName && <strong>{dmcaContactName}</strong>}
                {dmcaContactName && dmcaContactEmail && " — "}
                {dmcaContactEmail && (
                  <a className="text-primary underline underline-offset-4" href={`mailto:${dmcaContactEmail}`}>
                    {dmcaContactEmail}
                  </a>
                )}
              </p>
            )}
          </CardContent>
        </Card>

        {submitted ? (
          <Card className="border-emerald-300/50 bg-emerald-50 dark:bg-emerald-950/30">
            <CardContent className="p-8 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-600" />
              <h2 className="text-xl font-bold">Laporan berhasil terkirim</h2>
              <p className="text-sm text-muted-foreground">
                Terima kasih. Kami akan meninjau laporan Anda dan menghubungi Anda jika diperlukan
                informasi tambahan.
              </p>
              <Button variant="outline" onClick={() => setSubmitted(false)}>
                Kirim laporan lain
              </Button>
            </CardContent>
          </Card>
        ) : (
          <form onSubmit={onSubmit} className="space-y-6">
            <Card>
              <CardContent className="p-6 md:p-8 space-y-5">
                <h2 className="font-semibold text-lg">Konten yang dilaporkan</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="songTitle">Judul lagu</Label>
                    <Input id="songTitle" value={form.songTitle} onChange={update("songTitle")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="songArtist">Artis</Label>
                    <Input id="songArtist" value={form.songArtist} onChange={update("songArtist")} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="songSlug">Slug atau URL halaman</Label>
                  <Input
                    id="songSlug"
                    placeholder="contoh: lagu-saya-artis-x"
                    value={form.songSlug}
                    onChange={update("songSlug")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="originalUrl">URL karya asli (jika ada)</Label>
                  <Input
                    id="originalUrl"
                    type="url"
                    placeholder="https://..."
                    value={form.originalUrl}
                    onChange={update("originalUrl")}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 md:p-8 space-y-5">
                <h2 className="font-semibold text-lg">Identitas pelapor</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reporterName">
                      Nama lengkap <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="reporterName"
                      required
                      value={form.reporterName}
                      onChange={update("reporterName")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reporterEmail">
                      Email <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="reporterEmail"
                      type="email"
                      required
                      value={form.reporterEmail}
                      onChange={update("reporterEmail")}
                    />
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reporterRole">Peran Anda</Label>
                    <Input
                      id="reporterRole"
                      placeholder="Pemilik hak / Kuasa hukum / Manajer"
                      value={form.reporterRole}
                      onChange={update("reporterRole")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rightsHolder">Pemilik hak cipta</Label>
                    <Input
                      id="rightsHolder"
                      placeholder="Nama label / publisher / artis"
                      value={form.rightsHolder}
                      onChange={update("rightsHolder")}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 md:p-8 space-y-5">
                <h2 className="font-semibold text-lg">Deskripsi pelanggaran</h2>
                <div className="space-y-1.5">
                  <Label htmlFor="description">
                    Jelaskan pelanggaran <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="description"
                    required
                    minLength={10}
                    rows={5}
                    placeholder="Jelaskan bagian mana yang melanggar hak cipta Anda dan bukti kepemilikan."
                    value={form.description}
                    onChange={update("description")}
                  />
                  <p className="text-xs text-muted-foreground">Minimal 10 karakter.</p>
                </div>

                <label className="flex items-start gap-3 text-sm">
                  <Checkbox
                    checked={form.swornStatement}
                    onCheckedChange={(v) =>
                      setForm((prev) => ({ ...prev, swornStatement: v === true }))
                    }
                    className="mt-0.5"
                  />
                  <span>
                    Saya menyatakan dengan sebenarnya, di bawah sumpah, bahwa informasi dalam
                    laporan ini akurat dan saya adalah pemilik hak cipta atau pihak yang berwenang
                    untuk bertindak atas nama pemilik hak cipta yang diduga dilanggar.
                  </span>
                </label>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={create.isPending} size="lg">
                {create.isPending ? "Mengirim..." : "Kirim Laporan DMCA"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </PublicLayout>
  );
}
