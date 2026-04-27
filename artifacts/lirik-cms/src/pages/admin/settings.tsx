import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { Save, Loader2, Globe, Search, Zap, Image as ImageIcon, Languages, DollarSign } from "lucide-react";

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
              <TabsList className="grid grid-cols-3 md:grid-cols-6 h-auto p-1 bg-muted/50 w-full rounded-xl gap-1 mb-6">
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
                                Menambahkan JSON-LD (MusicComposition) untuk membantu Google memahami data lirik.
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
                    <CardTitle>Pengaturan Iklan</CardTitle>
                    <CardDescription>Monetisasi situs Lirik CMS Anda.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="adsenseEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Aktifkan Google AdSense</FormLabel>
                            <FormDescription>
                              Tampilkan iklan di halaman lirik.
                            </FormDescription>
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
                            <FormLabel>Kode Iklan / Data-Ad-Slot</FormLabel>
                            <FormControl>
                              <Input placeholder="Misal: 1234567890" {...field} />
                            </FormControl>
                            <FormDescription>Masukkan ID slot iklan AdSense Anda.</FormDescription>
                          </FormItem>
                        )}
                      />
                    )}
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