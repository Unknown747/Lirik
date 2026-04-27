import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { Save, Loader2, Globe, Search, Zap, Image as ImageIcon, Languages, DollarSign, KeyRound, Lock, ShieldAlert } from "lucide-react";
import { AdSlot, type AdSlotName } from "@/components/ad-slot";
import { useChangePassword } from "@/lib/auth";

const AD_SLOTS: { name: AdSlotName; label: string; description: string }[] = [
  { name: "header", label: "Header Banner", description: "Tampil di bawah header pada semua halaman." },
  { name: "home_after_hero", label: "Home — Setelah Hero", description: "Tepat di bawah judul besar di beranda." },
  { name: "home_in_grid", label: "Home — Tengah Grid Lagu", description: "Disisipkan di tengah daftar lagu beranda." },
  { name: "song_top", label: "Halaman Lagu — Atas Konten", description: "Antara cover lagu dan lirik." },
  { name: "song_after_lyrics", label: "Halaman Lagu — Setelah Lirik", description: "Sesudah teks lirik selesai." },
  { name: "song_sidebar", label: "Halaman Lagu — Sidebar", description: "Di kolom kanan halaman lagu." },
  { name: "song_bottom", label: "Halaman Lagu — Bawah", description: "Sebelum bagian komentar." },
  { name: "footer", label: "Footer Banner", description: "Tampil di atas footer pada semua halaman." },
];

const adSlotConfigSchema = z.object({
  enabled: z.boolean(),
  html: z.string(),
});

const adsSchema = z.object({
  enabled: z.boolean(),
  demoMode: z.boolean(),
  slots: z.record(adSlotConfigSchema),
});

const defaultAds = {
  enabled: true,
  demoMode: true,
  slots: AD_SLOTS.reduce(
    (acc, s) => {
      acc[s.name] = { enabled: true, html: "" };
      return acc;
    },
    {} as Record<string, { enabled: boolean; html: string }>,
  ),
};

const settingsSchema = z.object({
  siteName: z.string().min(1, "Nama situs wajib diisi"),
  siteTagline: z.string(),
  siteDescription: z.string(),
  siteUrl: z.string().url("URL tidak valid"),
  defaultLanguage: z.string(),
  themeMode: z.enum(["light", "dark", "auto"]),
  accentColor: z.string(),
  
  metaTitleTemplate: z.string(),
  metaDescriptionTemplate: z.string(),
  enableSchema: z.boolean(),
  enableSitemap: z.boolean(),
  googleSiteVerification: z.string(),
  googleAnalyticsId: z.string(),
  googleTagManagerId: z.string(),
  
  enableCache: z.boolean(),
  cacheTtlSeconds: z.coerce.number().min(0),
  enableLazyLoad: z.boolean(),
  minifyAssets: z.boolean(),
  preconnectGoogleFonts: z.boolean(),
  
  enableImageCompression: z.boolean(),
  imageQuality: z.coerce.number().min(1).max(100),
  enableWebp: z.boolean(),
  
  enableMultilingual: z.boolean(),
  enabledLanguages: z.array(z.string()),
  
  adsenseEnabled: z.boolean(),
  adsenseSlot: z.string(),

  ads: adsSchema,

  integrations: z.object({
    openaiApiKey: z.string(),
    openaiBaseUrl: z.string(),
    geniusApiKey: z.string(),
    musixmatchApiKey: z.string(),
  }),

  safety: z.object({
    snippetMode: z.enum(["off", "auto", "always"]),
    snippetMaxLines: z.coerce.number().min(1).max(40),
    noindexUnverified: z.boolean(),
    dmcaContactEmail: z.string(),
    dmcaContactName: z.string(),
    autoTakedownOnRemoved: z.boolean(),
  }),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function AdminSettings() {
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      siteName: "",
      siteTagline: "",
      siteDescription: "",
      siteUrl: "",
      defaultLanguage: "id",
      themeMode: "light",
      accentColor: "",
      metaTitleTemplate: "",
      metaDescriptionTemplate: "",
      enableSchema: true,
      enableSitemap: true,
      enableCache: true,
      cacheTtlSeconds: 3600,
      enableLazyLoad: true,
      minifyAssets: true,
      preconnectGoogleFonts: true,
      enableImageCompression: true,
      imageQuality: 80,
      enableWebp: true,
      enableMultilingual: false,
      enabledLanguages: ["id"],
      adsenseEnabled: false,
      adsenseSlot: "",
      googleSiteVerification: "",
      googleAnalyticsId: "",
      googleTagManagerId: "",
      ads: defaultAds,
      integrations: {
        openaiApiKey: "",
        openaiBaseUrl: "",
        geniusApiKey: "",
        musixmatchApiKey: "",
      },
      safety: {
        snippetMode: "auto",
        snippetMaxLines: 8,
        noindexUnverified: true,
        dmcaContactEmail: "",
        dmcaContactName: "",
        autoTakedownOnRemoved: true,
      },
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        siteName: settings.siteName,
        siteTagline: settings.siteTagline,
        siteDescription: settings.siteDescription,
        siteUrl: settings.siteUrl,
        defaultLanguage: settings.defaultLanguage,
        themeMode: settings.themeMode as any,
        accentColor: settings.accentColor,
        metaTitleTemplate: settings.metaTitleTemplate,
        metaDescriptionTemplate: settings.metaDescriptionTemplate,
        enableSchema: settings.enableSchema,
        enableSitemap: settings.enableSitemap,
        enableCache: settings.enableCache,
        cacheTtlSeconds: settings.cacheTtlSeconds,
        enableLazyLoad: settings.enableLazyLoad,
        minifyAssets: settings.minifyAssets,
        preconnectGoogleFonts: settings.preconnectGoogleFonts,
        enableImageCompression: settings.enableImageCompression,
        imageQuality: settings.imageQuality,
        enableWebp: settings.enableWebp,
        enableMultilingual: settings.enableMultilingual,
        enabledLanguages: settings.enabledLanguages,
        adsenseEnabled: settings.adsenseEnabled,
        adsenseSlot: settings.adsenseSlot,
        googleSiteVerification: (settings as any).googleSiteVerification ?? "",
        googleAnalyticsId: (settings as any).googleAnalyticsId ?? "",
        googleTagManagerId: (settings as any).googleTagManagerId ?? "",
        ads: {
          enabled: settings.ads?.enabled ?? defaultAds.enabled,
          demoMode: settings.ads?.demoMode ?? defaultAds.demoMode,
          slots: AD_SLOTS.reduce(
            (acc, s) => {
              const v = settings.ads?.slots?.[s.name];
              acc[s.name] = {
                enabled: v?.enabled ?? true,
                html: v?.html ?? "",
              };
              return acc;
            },
            {} as Record<string, { enabled: boolean; html: string }>,
          ),
        },
        integrations: {
          openaiApiKey: settings.integrations?.openaiApiKey ?? "",
          openaiBaseUrl: settings.integrations?.openaiBaseUrl ?? "",
          geniusApiKey: (settings.integrations as any)?.geniusApiKey ?? "",
          musixmatchApiKey: (settings.integrations as any)?.musixmatchApiKey ?? "",
        },
        safety: {
          snippetMode: ((settings as any).safety?.snippetMode as any) ?? "auto",
          snippetMaxLines: (settings as any).safety?.snippetMaxLines ?? 8,
          noindexUnverified: (settings as any).safety?.noindexUnverified ?? true,
          dmcaContactEmail: (settings as any).safety?.dmcaContactEmail ?? "",
          dmcaContactName: (settings as any).safety?.dmcaContactName ?? "",
          autoTakedownOnRemoved: (settings as any).safety?.autoTakedownOnRemoved ?? true,
        },
      });
    }
  }, [settings, form]);

  const onSubmit = async (data: SettingsFormValues) => {
    try {
      await updateSettings.mutateAsync({ data: data as any });
      toast({ title: "Pengaturan berhasil disimpan" });
      queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
    } catch (error) {
      toast({ title: "Gagal menyimpan pengaturan", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl pb-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pengaturan Situs</h1>
          <p className="text-muted-foreground mt-1">Konfigurasi global untuk situs Lirik CMS Anda.</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="flex justify-end sticky top-[60px] md:top-0 z-10 bg-background/95 backdrop-blur py-2 mb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
              <Button type="submit" disabled={updateSettings.isPending} className="gap-2">
                {updateSettings.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Simpan Pengaturan
              </Button>
            </div>

            <Tabs defaultValue="umum" className="w-full">
              <TabsList className="grid grid-cols-3 md:grid-cols-9 h-auto p-1 bg-muted/50 w-full rounded-xl gap-1 mb-6">
                <TabsTrigger value="umum" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <Globe className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Umum</span>
                </TabsTrigger>
                <TabsTrigger value="seo" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <Search className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">SEO</span>
                </TabsTrigger>
                <TabsTrigger value="performance" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <Zap className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Performa</span>
                </TabsTrigger>
                <TabsTrigger value="image" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <ImageIcon className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Gambar</span>
                </TabsTrigger>
                <TabsTrigger value="language" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <Languages className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Bahasa</span>
                </TabsTrigger>
                <TabsTrigger value="ads" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <DollarSign className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Iklan</span>
                </TabsTrigger>
                <TabsTrigger value="integrations" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <KeyRound className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">API Keys</span>
                </TabsTrigger>
                <TabsTrigger value="account" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <Lock className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Akun</span>
                </TabsTrigger>
                <TabsTrigger value="safety" className="data-[state=active]:bg-background rounded-lg py-2.5">
                  <ShieldAlert className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Hak Cipta</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="umum" className="space-y-4 outline-none">
                <Card>
                  <CardHeader>
                    <CardTitle>Informasi Dasar</CardTitle>
                    <CardDescription>Detail utama tentang situs web Anda.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="siteName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nama Situs</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="siteTagline"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Slogan (Tagline)</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormDescription>Dalam beberapa kata, jelaskan tentang situs ini.</FormDescription>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="siteUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>URL Situs</FormLabel>
                          <FormControl>
                            <Input type="url" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="siteDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Deskripsi Singkat</FormLabel>
                          <FormControl>
                            <Textarea {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="seo" className="space-y-4 outline-none">
                <Card>
                  <CardHeader>
                    <CardTitle>Pengaturan SEO</CardTitle>
                    <CardDescription>Konfigurasi bagaimana mesin pencari melihat situs Anda.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="metaTitleTemplate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Format Judul Halaman Lagu</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormDescription>Gunakan token: %title%, %artist%, %sitename%</FormDescription>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="metaDescriptionTemplate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Format Deskripsi Meta Default</FormLabel>
                          <FormControl>
                            <Textarea {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <div className="space-y-4 pt-4 border-t">
                      <FormField
                        control={form.control}
                        name="enableSchema"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Aktifkan Schema.org Markup</FormLabel>
                              <FormDescription>
                                Menambahkan JSON-LD (MusicComposition + FAQ) untuk membantu Google memahami data lirik.
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="enableSitemap"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Aktifkan XML Sitemap</FormLabel>
                              <FormDescription>
                                Membuat sitemap dinamis otomatis untuk Google Search Console.
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                      <div>
                        <h3 className="text-base font-semibold mb-1">Google Search Console</h3>
                        <p className="text-sm text-muted-foreground mb-4">Verifikasi kepemilikan situs di Google.</p>
                      </div>
                      <FormField
                        control={form.control}
                        name="googleSiteVerification"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Kode Verifikasi Google</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="xxxxxxxxxxxxxxxxxxxx" />
                            </FormControl>
                            <FormDescription>
                              Isi dengan kode dari Google Search Console (konten tag meta google-site-verification).
                            </FormDescription>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                      <div>
                        <h3 className="text-base font-semibold mb-1">Google Analytics & Tag Manager</h3>
                        <p className="text-sm text-muted-foreground mb-4">Pantau trafik dan konversi situs Anda.</p>
                      </div>
                      <FormField
                        control={form.control}
                        name="googleAnalyticsId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Google Analytics 4 Measurement ID</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="G-XXXXXXXXXX" />
                            </FormControl>
                            <FormDescription>
                              Temukan di Google Analytics: Admin → Data Streams → Web Stream.
                            </FormDescription>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="googleTagManagerId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Google Tag Manager Container ID</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="GTM-XXXXXXX" />
                            </FormControl>
                            <FormDescription>
                              Masukkan GTM-ID jika Anda menggunakan Google Tag Manager (opsional, prioritas lebih tinggi dari GA4).
                            </FormDescription>
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="performance" className="space-y-4 outline-none">
                <Card>
                  <CardHeader>
                    <CardTitle>Kecepatan & Performa</CardTitle>
                    <CardDescription>Optimalkan waktu muat halaman untuk pembaca.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="enableCache"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Aktifkan Caching API</FormLabel>
                            <FormDescription>
                              Menyimpan respons API untuk sementara guna mempercepat waktu muat.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {form.watch("enableCache") && (
                      <FormField
                        control={form.control}
                        name="cacheTtlSeconds"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Durasi Cache (detik)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      control={form.control}
                      name="enableLazyLoad"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Lazy Load Gambar</FormLabel>
                            <FormDescription>
                              Menunda pemuatan gambar di luar layar (meningkatkan Core Web Vitals).
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="image" className="space-y-4 outline-none">
                <Card>
                  <CardHeader>
                    <CardTitle>Pengoptimalan Gambar</CardTitle>
                    <CardDescription>Kurangi ukuran file gambar tanpa mengurangi kualitas.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="enableImageCompression"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Kompresi Gambar Otomatis</FormLabel>
                            <FormDescription>
                              Kompres cover album saat diunggah.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {form.watch("enableImageCompression") && (
                      <FormField
                        control={form.control}
                        name="imageQuality"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Kualitas Gambar: {field.value}%</FormLabel>
                            <FormControl>
                              <Slider
                                min={1}
                                max={100}
                                step={1}
                                defaultValue={[field.value]}
                                onValueChange={(val) => field.onChange(val[0])}
                                className="py-4"
                              />
                            </FormControl>
                            <FormDescription>Rekomendasi: 80% untuk keseimbangan kualitas dan ukuran.</FormDescription>
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      control={form.control}
                      name="enableWebp"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Konversi ke WebP</FormLabel>
                            <FormDescription>
                              Simpan gambar dalam format WebP generasi berikutnya.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="language" className="space-y-4 outline-none">
                <Card>
                  <CardHeader>
                    <CardTitle>Multibahasa</CardTitle>
                    <CardDescription>Pengaturan dukungan berbagai bahasa lirik.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="defaultLanguage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bahasa Utama Situs</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih bahasa utama" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="id">Indonesia</SelectItem>
                              <SelectItem value="en">Inggris</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="enableMultilingual"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Dukungan Multibahasa</FormLabel>
                            <FormDescription>
                              Izinkan filter bahasa lirik di halaman publik.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="ads" className="space-y-4 outline-none">
                <Card>
                  <CardHeader>
                    <CardTitle>Pengaturan Iklan Global</CardTitle>
                    <CardDescription>
                      Aktifkan iklan situs dan pilih mode demo untuk pratinjau sebelum memasang kode iklan asli.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="ads.enabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Aktifkan Semua Iklan</FormLabel>
                            <FormDescription>
                              Master switch — jika dimatikan, tidak ada slot iklan yang ditampilkan.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="ads.demoMode"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Mode Demo</FormLabel>
                            <FormDescription>
                              Tampilkan placeholder iklan (kotak bertanda "Demo") sebagai pengganti kode iklan asli.
                              Cocok untuk uji tata letak sebelum menempel script AdSense / iklan jaringan lain.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Spot Iklan</CardTitle>
                    <CardDescription>
                      Aktifkan/nonaktifkan masing-masing posisi iklan dan tempelkan kode iklan (HTML/JS) per slot.
                      Saat Mode Demo aktif, kode iklan diabaikan dan placeholder ditampilkan.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {AD_SLOTS.map((slot) => (
                      <div key={slot.name} className="rounded-lg border p-4 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-0.5">
                            <div className="font-semibold">{slot.label}</div>
                            <div className="text-xs text-muted-foreground">{slot.description}</div>
                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground/70 mt-1">
                              slot: {slot.name}
                            </div>
                          </div>
                          <FormField
                            control={form.control}
                            name={`ads.slots.${slot.name}.enabled` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>

                        {form.watch(`ads.slots.${slot.name}.enabled` as const) && (
                          <>
                            <FormField
                              control={form.control}
                              name={`ads.slots.${slot.name}.html` as const}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">Kode Iklan (HTML / JavaScript)</FormLabel>
                                  <FormControl>
                                    <Textarea
                                      placeholder='Contoh: <script ...></script> atau <ins class="adsbygoogle" ...></ins>'
                                      rows={4}
                                      className="font-mono text-xs"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormDescription className="text-xs">
                                    Tempel kode dari AdSense / Adstera / jaringan iklan lain. Akan disuntik apa adanya
                                    saat Mode Demo dimatikan.
                                  </FormDescription>
                                </FormItem>
                              )}
                            />

                            {form.watch("ads.enabled") && (
                              <div className="pt-2 border-t border-dashed">
                                <div className="text-[10px] uppercase tracking-wider text-muted-foreground/70 mb-2">
                                  Pratinjau
                                </div>
                                <AdSlot name={slot.name} />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Google AdSense (Legacy)</CardTitle>
                    <CardDescription>
                      Kolom lama untuk satu slot AdSense. Anda boleh mengabaikannya — gunakan "Spot Iklan" di atas
                      yang lebih fleksibel.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="adsenseEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Aktifkan AdSense Lama</FormLabel>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {form.watch("adsenseEnabled") && (
                      <FormField
                        control={form.control}
                        name="adsenseSlot"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Data-Ad-Slot</FormLabel>
                            <FormControl>
                              <Input placeholder="Misal: 1234567890" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="integrations" className="space-y-4 outline-none">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <KeyRound className="w-5 h-5" /> OpenAI
                    </CardTitle>
                    <CardDescription>
                      Digunakan untuk fitur Generate Lirik &amp; Cover otomatis. Perubahan langsung aktif tanpa restart.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="integrations.openaiApiKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>OpenAI API Key</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              autoComplete="off"
                              placeholder="sk-..."
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            Disimpan terenkripsi di database. Field menampilkan nilai yang dimaskingsetelah disimpan — kosongkan dan ketik baru untuk mengganti.
                          </p>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="integrations.openaiBaseUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>OpenAI Base URL</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="https://api.openai.com/v1"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            Kosongkan untuk memakai default OpenAI. Bisa diisi endpoint kompatibel (Azure, OpenRouter, dll.).
                          </p>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <KeyRound className="w-5 h-5" /> Genius
                    </CardTitle>
                    <CardDescription>
                      Digunakan untuk fitur Cari Lirik otomatis dari Genius. Daftar gratis di <a href="https://genius.com/api-clients" target="_blank" rel="noopener noreferrer" className="underline">genius.com/api-clients</a>.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <FormField
                      control={form.control}
                      name="integrations.geniusApiKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Genius Client Access Token</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              autoComplete="off"
                              placeholder="Masukkan Client Access Token..."
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            Disimpan terenkripsi. Kosongkan dan ketik baru untuk mengganti.
                          </p>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <KeyRound className="w-5 h-5" /> Musixmatch
                    </CardTitle>
                    <CardDescription>
                      Digunakan sebagai sumber kedua pencarian lirik. Daftar gratis di <a href="https://developer.musixmatch.com" target="_blank" rel="noopener noreferrer" className="underline">developer.musixmatch.com</a>.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <FormField
                      control={form.control}
                      name="integrations.musixmatchApiKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Musixmatch API Key</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              autoComplete="off"
                              placeholder="Masukkan API Key..."
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            Disimpan terenkripsi. Kosongkan dan ketik baru untuk mengganti.
                          </p>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

              </TabsContent>

              <TabsContent value="account" className="space-y-4 outline-none">
                <ChangePasswordCard />
              </TabsContent>

              <TabsContent value="safety" className="space-y-4 outline-none">
                <Card>
                  <CardHeader>
                    <CardTitle>Mode Snippet & Indeksasi</CardTitle>
                    <CardDescription>
                      Untuk lagu yang lisensinya belum diverifikasi, sistem dapat memotong lirik dan menambahkan tag noindex agar mesin pencari tidak mengindeks halaman.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="safety.snippetMode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mode Snippet</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="off">Mati — tampilkan lirik penuh</SelectItem>
                              <SelectItem value="auto">Otomatis — potong jika lisensi belum verified/licensed</SelectItem>
                              <SelectItem value="always">Selalu — selalu potong di publik</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Mode aman untuk konten dari sumber yang belum berlisensi.
                          </FormDescription>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="safety.snippetMaxLines"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Baris Maksimal Snippet</FormLabel>
                          <FormControl>
                            <Input type="number" min={1} max={40} {...field} />
                          </FormControl>
                          <FormDescription>1–40 baris pertama lirik akan ditampilkan.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="safety.noindexUnverified"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel>Noindex untuk Lagu Belum Verifikasi</FormLabel>
                            <FormDescription>
                              Tambahkan meta robots noindex pada halaman lagu dengan license_status=unverified.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="safety.autoTakedownOnRemoved"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel>Auto-takedown saat status removed</FormLabel>
                            <FormDescription>
                              Saat lagu ditandai license_status=removed, secara otomatis ubah status publish menjadi draft.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Kontak DMCA</CardTitle>
                    <CardDescription>
                      Informasi yang ditampilkan di halaman DMCA publik. Pemegang hak cipta dapat menghubungi alamat ini.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="safety.dmcaContactName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nama / Agen yang Ditunjuk</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Mis. Tim Kepatuhan Lirik CMS" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="safety.dmcaContactEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Kontak</FormLabel>
                          <FormControl>
                            <Input type="email" {...field} placeholder="dmca@contoh.com" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

            </Tabs>
          </form>
        </Form>
      </div>
    </AdminLayout>
  );
}

function ChangePasswordCard() {
  const { toast } = useToast();
  const changePassword = useChangePassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) {
      toast({ title: "Password baru minimal 8 karakter", variant: "destructive" });
      return;
    }
    if (next !== confirm) {
      toast({ title: "Konfirmasi password tidak cocok", variant: "destructive" });
      return;
    }
    try {
      await changePassword.mutateAsync({ currentPassword: current, newPassword: next });
      toast({ title: "Password berhasil diganti" });
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      toast({
        title: "Gagal mengganti password",
        description: err instanceof Error ? err.message : "Terjadi kesalahan",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="w-5 h-5" /> Ganti Password
        </CardTitle>
        <CardDescription>
          Setelah mengganti password, Anda tetap masuk pada sesi ini. Sesi baru akan memerlukan password baru.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="current-password">Password saat ini</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">Password baru</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="Minimal 8 karakter"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Konfirmasi password baru</Label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={changePassword.isPending}>
            {changePassword.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Simpan Password Baru
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}