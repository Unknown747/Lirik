import { useEffect, useState, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useGetSong, 
  useCreateSong, 
  useUpdateSong, 
  useAiGenerateLyrics, 
  useAiGenerateCover,
  useFetchLyricsFromSource,
  getGetSongQueryKey,
  getListSongsQueryKey,
  getGetDashboardStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/admin-layout";
import { RichTextEditor } from "@/components/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import {
  ArrowLeft,
  Sparkles,
  Image as ImageIcon,
  Save,
  Send,
  Loader2,
  X,
  Plus,
  Upload,
  Search,
} from "lucide-react";
import { uploadCoverFile } from "@/lib/upload-cover";

const songSchema = z.object({
  title: z.string().min(1, "Judul wajib diisi"),
  artist: z.string().min(1, "Artis wajib diisi"),
  slug: z.string().optional(),
  year: z.coerce.number().optional().nullable(),
  genre: z.string().optional().nullable(),
  lyrics: z.string().min(1, "Lirik wajib diisi"),
  meaning: z.string().optional().nullable(),
  facts: z.array(z.string()).optional(),
  coverImage: z.string().optional().nullable(),
  coverAlt: z.string().optional().nullable(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  focusKeyword: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  language: z.string().optional().nullable(),
  licenseSource: z.string().optional().nullable(),
  licenseStatus: z.enum(["verified", "unverified", "licensed", "removed"]).optional().nullable(),
  licenseSourceUrl: z.string().optional().nullable(),
  licenseNote: z.string().optional().nullable(),
  status: z.enum(["draft", "published", "scheduled"]),
  scheduledAt: z.string().optional().nullable(),
});

type SongFormValues = z.infer<typeof songSchema>;

export default function SongEditor() {
  const { id } = useParams<{ id?: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const isNew = !id || id === "new";

  const { data: song, isLoading: isLoadingSong } = useGetSong(id || "", {
    query: { enabled: !isNew && !!id, queryKey: ["getSong", id] }
  });

  const createSong = useCreateSong();
  const updateSong = useUpdateSong();
  const generateLyrics = useAiGenerateLyrics();
  const generateCover = useAiGenerateCover();
  const fetchLyrics = useFetchLyricsFromSource();

  const form = useForm<SongFormValues>({
    resolver: zodResolver(songSchema),
    defaultValues: {
      title: "",
      artist: "",
      slug: "",
      year: null,
      genre: "",
      lyrics: "",
      meaning: "",
      facts: [],
      coverImage: "",
      coverAlt: "",
      metaTitle: "",
      metaDescription: "",
      focusKeyword: "",
      tags: [],
      language: "id",
      licenseSource: "unknown",
      licenseStatus: "unverified",
      licenseSourceUrl: "",
      licenseNote: "",
      status: "draft",
      scheduledAt: "",
    },
  });

  const initializedForId = useRef<string | null>(null);

  useEffect(() => {
    if (song && initializedForId.current !== song.id) {
      initializedForId.current = song.id;
      form.reset({
        title: song.title,
        artist: song.artist,
        slug: song.slug,
        year: song.year,
        genre: song.genre,
        lyrics: song.lyrics,
        meaning: song.meaning,
        facts: song.facts || [],
        coverImage: song.coverImage,
        coverAlt: song.coverAlt,
        metaTitle: song.metaTitle,
        metaDescription: song.metaDescription,
        focusKeyword: song.focusKeyword,
        tags: song.tags || [],
        language: song.language,
        licenseSource: (song as any).licenseSource ?? "unknown",
        licenseStatus: ((song as any).licenseStatus as any) ?? "unverified",
        licenseSourceUrl: (song as any).licenseSourceUrl ?? "",
        licenseNote: (song as any).licenseNote ?? "",
        status: song.status as "draft" | "published" | "scheduled",
        scheduledAt: song.scheduledAt,
      });
    }
  }, [song, form]);

  const [factInput, setFactInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [isFetchDialogOpen, setIsFetchDialogOpen] = useState(false);
  const [fetchFormValues, setFetchFormValues] = useState({ title: "", artist: "" });
  const [aiFormValues, setAiFormValues] = useState({
    title: "",
    artist: "",
    year: "",
    genre: "",
    language: "id"
  });

  const onSubmit = async (data: SongFormValues) => {
    try {
      if (isNew) {
        const res = await createSong.mutateAsync({ data: data as any });
        toast({ title: "Lagu berhasil dibuat" });
        queryClient.invalidateQueries({ queryKey: getListSongsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        setLocation(`/admin/songs/${res.id}/edit`);
      } else {
        await updateSong.mutateAsync({ id: id!, data: data as any });
        toast({ title: "Lagu berhasil diperbarui" });
        queryClient.invalidateQueries({ queryKey: getGetSongQueryKey(id!) });
        queryClient.invalidateQueries({ queryKey: getListSongsQueryKey() });
      }
    } catch (error) {
      toast({ title: "Terjadi kesalahan saat menyimpan", variant: "destructive" });
    }
  };

  const handleGenerateLyrics = async () => {
    if (!aiFormValues.title || !aiFormValues.artist) {
      toast({ title: "Judul dan Artis wajib diisi", variant: "destructive" });
      return;
    }
    
    try {
      const result = await generateLyrics.mutateAsync({
        data: {
          title: aiFormValues.title,
          artist: aiFormValues.artist,
          year: aiFormValues.year ? parseInt(aiFormValues.year) : undefined,
          genre: aiFormValues.genre || undefined,
          language: aiFormValues.language,
        }
      });

      form.setValue("title", result.title);
      form.setValue("artist", result.artist);
      if (result.year) form.setValue("year", result.year);
      form.setValue("lyrics", result.lyrics);
      form.setValue("meaning", result.meaning);
      form.setValue("facts", result.facts);
      form.setValue("metaTitle", result.metaTitle);
      form.setValue("metaDescription", result.metaDescription);
      form.setValue("tags", result.tags);
      if (result.focusKeyword) form.setValue("focusKeyword", result.focusKeyword);
      if (result.coverAlt) form.setValue("coverAlt", result.coverAlt);
      
      setIsAiDialogOpen(false);
      toast({ title: "Konten berhasil dibuat" });
    } catch (error) {
      toast({ title: "Gagal membuat konten", variant: "destructive" });
    }
  };

  const handleFetchLyrics = async () => {
    if (!fetchFormValues.title || !fetchFormValues.artist) {
      toast({ title: "Judul dan Artis wajib diisi", variant: "destructive" });
      return;
    }
    try {
      const result = await fetchLyrics.mutateAsync({
        data: { title: fetchFormValues.title, artist: fetchFormValues.artist },
      });
      if (!result.found) {
        toast({ title: "Lirik tidak ditemukan di semua sumber", variant: "destructive" });
        return;
      }
      form.setValue("lyrics", result.lyrics, { shouldDirty: true });
      if (result.title) form.setValue("title", result.title);
      if (result.artist) form.setValue("artist", result.artist);
      setIsFetchDialogOpen(false);
      toast({ title: `Lirik berhasil diambil dari ${result.source}` });
    } catch {
      toast({ title: "Gagal mengambil lirik", variant: "destructive" });
    }
  };

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const url = await uploadCoverFile(file);
      form.setValue("coverImage", url, { shouldDirty: true });
      toast({ title: "Gambar cover berhasil diunggah" });
    } catch (err) {
      toast({
        title: "Gagal mengunggah gambar",
        description: err instanceof Error ? err.message : "Terjadi kesalahan",
        variant: "destructive",
      });
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleGenerateCover = async () => {
    const title = form.getValues("title");
    const artist = form.getValues("artist");
    const genre = form.getValues("genre");

    if (!title || !artist) {
      toast({ title: "Isi Judul dan Artis terlebih dahulu", variant: "destructive" });
      return;
    }

    try {
      const result = await generateCover.mutateAsync({
        data: { title, artist, genre: genre || undefined }
      });
      form.setValue("coverImage", result.dataUrl);
      toast({ title: "Cover berhasil dibuat" });
    } catch (error) {
      toast({ title: "Gagal membuat cover", variant: "destructive" });
    }
  };

  if (!isNew && isLoadingSong) {
    return (
      <AdminLayout>
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  const metaTitle = form.watch("metaTitle") || "";
  const metaDescription = form.watch("metaDescription") || "";

  return (
    <AdminLayout>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Top Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sticky top-[60px] z-20 bg-background/95 backdrop-blur py-4 border-b -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setLocation("/admin/songs")} type="button">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h1 className="text-2xl font-bold tracking-tight">{isNew ? "Tambah Lagu" : "Edit Lagu"}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Dialog open={isFetchDialogOpen} onOpenChange={setIsFetchDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="gap-2"
                    type="button"
                    onClick={() => {
                      setFetchFormValues({
                        title: form.getValues("title") || "",
                        artist: form.getValues("artist") || "",
                      });
                    }}
                  >
                    <Search className="h-4 w-4" />
                    Cari Lirik
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Cari Lirik dari Sumber Eksternal</DialogTitle>
                  </DialogHeader>
                  <p className="text-sm text-muted-foreground -mt-2">
                    Mencari dari Genius, Musixmatch, dan sumber lainnya secara otomatis.
                  </p>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label>Judul Lagu</Label>
                      <Input
                        value={fetchFormValues.title}
                        onChange={e => setFetchFormValues({ ...fetchFormValues, title: e.target.value })}
                        placeholder="cth. Cinta Luar Biasa"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Artis</Label>
                      <Input
                        value={fetchFormValues.artist}
                        onChange={e => setFetchFormValues({ ...fetchFormValues, artist: e.target.value })}
                        placeholder="cth. Andmesh"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      onClick={handleFetchLyrics}
                      disabled={fetchLyrics.isPending}
                      className="w-full gap-2"
                    >
                      {fetchLyrics.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                      {fetchLyrics.isPending ? "Mencari lirik..." : "Cari & Ambil Lirik"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={isAiDialogOpen} onOpenChange={setIsAiDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="secondary" className="gap-2" type="button">
                    <Sparkles className="h-4 w-4 text-purple-500" />
                    Buat Konten
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Buat Konten Lagu</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label>Judul Lagu</Label>
                      <Input value={aiFormValues.title} onChange={e => setAiFormValues({...aiFormValues, title: e.target.value})} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Artis</Label>
                      <Input value={aiFormValues.artist} onChange={e => setAiFormValues({...aiFormValues, artist: e.target.value})} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label>Tahun (Opsional)</Label>
                        <Input value={aiFormValues.year} onChange={e => setAiFormValues({...aiFormValues, year: e.target.value})} type="number" />
                      </div>
                      <div className="grid gap-2">
                        <Label>Genre (Opsional)</Label>
                        <Input value={aiFormValues.genre} onChange={e => setAiFormValues({...aiFormValues, genre: e.target.value})} />
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" onClick={handleGenerateLyrics} disabled={generateLyrics.isPending} className="w-full gap-2">
                      {generateLyrics.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      {generateLyrics.isPending ? "Menyiapkan konten (10-30s)..." : "Buat Lirik & Info"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Button type="submit" disabled={createSong.isPending || updateSong.isPending} className="gap-2">
                {(createSong.isPending || updateSong.isPending) ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  form.getValues("status") === "published" ? <Send className="h-4 w-4" /> : <Save className="h-4 w-4" />
                )}
                {form.watch("status") === "published" ? "Publikasikan" : "Simpan"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content Area */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Judul Lagu *</FormLabel>
                          <FormControl>
                            <Input placeholder="Misal: Sempurna" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="artist"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Artis *</FormLabel>
                          <FormControl>
                            <Input placeholder="Misal: Andra & The Backbone" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="year"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tahun</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Misal: 2007" {...field} value={field.value || ""} onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : null)} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="genre"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Genre</FormLabel>
                          <FormControl>
                            <Input placeholder="Misal: Pop Rock" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Lirik Lagu *</CardTitle>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="lyrics"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <RichTextEditor value={field.value} onChange={field.onChange} placeholder="Mulai menulis lirik..." />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Makna Lagu</CardTitle>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="meaning"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea placeholder="Jelaskan makna atau cerita di balik lagu ini..." className="min-h-[150px]" {...field} value={field.value || ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Fakta Singkat</CardTitle>
                  <CardDescription>Tambahkan fakta-fakta menarik tentang lagu ini.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Fakta baru..." 
                      value={factInput} 
                      onChange={e => setFactInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (factInput.trim()) {
                            form.setValue('facts', [...(form.getValues('facts') || []), factInput.trim()]);
                            setFactInput("");
                          }
                        }
                      }}
                    />
                    <Button 
                      type="button" 
                      onClick={() => {
                        if (factInput.trim()) {
                          form.setValue('facts', [...(form.getValues('facts') || []), factInput.trim()]);
                          setFactInput("");
                        }
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {form.watch("facts")?.map((fact, i) => (
                      <div key={i} className="flex items-start justify-between gap-2 bg-muted p-2 rounded-md group">
                        <span className="text-sm">{fact}</span>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100"
                          onClick={() => {
                            const newFacts = [...(form.getValues('facts') || [])];
                            newFacts.splice(i, 1);
                            form.setValue('facts', newFacts);
                          }}
                        >
                          <X className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Tags</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2 mb-4">
                    <Input 
                      placeholder="Tambah tag..." 
                      value={tagInput} 
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (tagInput.trim()) {
                            const currentTags = form.getValues('tags') || [];
                            if (!currentTags.includes(tagInput.trim())) {
                              form.setValue('tags', [...currentTags, tagInput.trim()]);
                            }
                            setTagInput("");
                          }
                        }
                      }}
                    />
                    <Button 
                      type="button" 
                      onClick={() => {
                        if (tagInput.trim()) {
                          const currentTags = form.getValues('tags') || [];
                          if (!currentTags.includes(tagInput.trim())) {
                            form.setValue('tags', [...currentTags, tagInput.trim()]);
                          }
                          setTagInput("");
                        }
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {form.watch("tags")?.map((tag, i) => (
                      <Badge key={i} variant="secondary" className="gap-1 px-2 py-1">
                        {tag}
                        <button
                          type="button"
                          onClick={() => {
                            const newTags = [...(form.getValues('tags') || [])];
                            newTags.splice(i, 1);
                            form.setValue('tags', newTags);
                          }}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar Area */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Publikasi</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="published">Diterbitkan</SelectItem>
                            <SelectItem value="scheduled">Terjadwal</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  
                  {form.watch("status") === "scheduled" && (
                    <FormField
                      control={form.control}
                      name="scheduledAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Jadwal Rilis</FormLabel>
                          <FormControl>
                            <Input type="datetime-local" {...field} value={field.value || ""} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  )}

                  <FormField
                    control={form.control}
                    name="language"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bahasa</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value || "id"}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih bahasa" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="id">Indonesia</SelectItem>
                            <SelectItem value="en">Inggris</SelectItem>
                            <SelectItem value="ms">Melayu</SelectItem>
                            <SelectItem value="jw">Jawa</SelectItem>
                            <SelectItem value="kr">Korea</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Cover Image</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="aspect-square w-full rounded-lg bg-muted border-2 border-dashed flex flex-col items-center justify-center overflow-hidden relative">
                    {form.watch("coverImage") ? (
                      <img src={form.watch("coverImage") || ""} alt="Cover" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-muted-foreground opacity-50" />
                    )}
                  </div>
                  <div className="flex gap-2">
                    <FormField
                      control={form.control}
                      name="coverImage"
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input placeholder="URL Gambar..." {...field} value={field.value || ""} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => coverFileInputRef.current?.click()}
                      disabled={isUploadingCover}
                      title="Unggah Gambar dari Komputer"
                    >
                      {isUploadingCover ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleGenerateCover}
                      disabled={generateCover.isPending}
                      title="Buat Cover"
                    >
                      {generateCover.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-purple-500" />}
                    </Button>
                  </div>
                  <input
                    ref={coverFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleCoverFileChange}
                  />
                  <p className="text-xs text-muted-foreground">
                    Tempel URL gambar, unggah dari komputer (maks 5 MB), atau buat dengan asisten konten.
                  </p>
                  <FormField
                    control={form.control}
                    name="coverAlt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Alt Text</FormLabel>
                        <FormControl>
                          <Input placeholder="Deskripsi gambar untuk SEO..." {...field} value={field.value || ""} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>SEO Panel</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="slug"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Slug</FormLabel>
                        <FormControl>
                          <Input placeholder="biarkan kosong untuk dibuat dari judul" {...field} />
                        </FormControl>
                        <FormDescription>Kosongkan agar dibuat dari judul</FormDescription>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="focusKeyword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Focus Keyword</FormLabel>
                        <FormControl>
                          <Input placeholder="Misal: lirik sempurna andra" {...field} value={field.value || ""} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="metaTitle"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex justify-between items-center">
                          <FormLabel>Meta Title</FormLabel>
                          <span className={`text-xs ${metaTitle.length > 60 ? 'text-destructive' : metaTitle.length > 40 ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                            {metaTitle.length}/60
                          </span>
                        </div>
                        <FormControl>
                          <Input {...field} value={field.value || ""} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="metaDescription"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex justify-between items-center">
                          <FormLabel>Meta Description</FormLabel>
                          <span className={`text-xs ${metaDescription.length > 155 ? 'text-destructive' : metaDescription.length > 120 ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                            {metaDescription.length}/155
                          </span>
                        </div>
                        <FormControl>
                          <Textarea className="h-24" {...field} value={field.value || ""} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {/* SERP Preview */}
                  <div className="mt-4 pt-4 border-t">
                    <Label className="mb-2 block">Google Preview</Label>
                    <div className="bg-white p-4 rounded-md border text-left">
                      <div className="text-xs text-[#202124] flex items-center gap-1 mb-1">
                        <span className="font-bold">Lirik CMS</span>
                        <span className="text-[#5f6368]"> › {form.watch("slug") || "judul-lagu"}</span>
                      </div>
                      <div className="text-lg text-[#1a0dab] font-medium leading-tight hover:underline cursor-pointer">
                        {metaTitle || `${form.watch("title")} - ${form.watch("artist")} | Lirik CMS`}
                      </div>
                      <div className="text-sm text-[#4d5156] mt-1 line-clamp-2">
                        {metaDescription || "Baca lirik lagu dan temukan makna di baliknya..."}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Lisensi & Hak Cipta</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="licenseStatus"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status Lisensi</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ?? "unverified"}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="unverified">Unverified — belum diverifikasi</SelectItem>
                            <SelectItem value="verified">Verified — sumber dipercaya</SelectItem>
                            <SelectItem value="licensed">Licensed — berlisensi resmi</SelectItem>
                            <SelectItem value="removed">Removed — di-takedown</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Mempengaruhi snippet publik & noindex.
                        </FormDescription>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="licenseSource"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sumber</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ?? "unknown"}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="unknown">Tidak diketahui</SelectItem>
                            <SelectItem value="original">Original — milik sendiri</SelectItem>
                            <SelectItem value="licensed">Licensed</SelectItem>
                            <SelectItem value="user-submitted">User-submitted</SelectItem>
                            <SelectItem value="genius">Genius</SelectItem>
                            <SelectItem value="musixmatch">Musixmatch</SelectItem>
                            <SelectItem value="lyrics-ovh">lyrics.ovh</SelectItem>
                            <SelectItem value="other">Lainnya</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="licenseSourceUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>URL Sumber</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="https://..."
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="licenseNote"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Catatan Lisensi</FormLabel>
                        <FormControl>
                          <Textarea
                            className="h-20"
                            placeholder="Catatan internal: nomor lisensi, persetujuan, dll."
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </Form>
    </AdminLayout>
  );
}