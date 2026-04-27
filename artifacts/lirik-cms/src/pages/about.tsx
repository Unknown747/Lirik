import { PublicLayout } from "@/components/layout/public-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Music } from "lucide-react";
import { useGetSettings } from "@workspace/api-client-react";
import { useSeo } from "@/hooks/use-seo";
import { siteName } from "@/lib/seo";

export default function About() {
  const { data: settings } = useGetSettings();
  useSeo({
    title: "Tentang Kami",
    siteName: siteName(settings),
    description:
      "Platform lirik lagu terpercaya dengan kumpulan lirik, makna, dan fakta lagu. Pelajari misi dan tim di balik Lirik CMS.",
  });
  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto py-12 space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex justify-center items-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-4">
            <Music className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight font-serif italic">Tentang Kami</h1>
          <p className="text-xl text-muted-foreground">
            Platform lirik lagu terpercaya untuk menemani momen bernyanyi Anda.
          </p>
        </div>

        <Card className="mt-8 border-none shadow-md">
          <CardContent className="p-8 prose prose-lg dark:prose-invert max-w-none">
            <p>
              <strong>Lirik CMS</strong> berawal dari kecintaan kami terhadap musik dan keinginan untuk memahami makna di balik setiap bait lagu. Kami menyadari bahwa musik adalah bahasa universal yang menyatukan perasaan, ingatan, dan harapan.
            </p>
            
            <h2 className="font-serif italic mt-8 text-2xl">Misi Kami</h2>
            <p>
              Misi kami sederhana: menjadi teman terbaik bagi para penikmat musik di Indonesia. Kami tidak hanya menyediakan teks lirik, tetapi juga berusaha menggali makna mendalam dan menyajikan fakta-fakta menarik di balik layar proses kreatif sebuah lagu.
            </p>
            
            <h2 className="font-serif italic mt-8 text-2xl">Apa yang Kami Tawarkan?</h2>
            <ul>
              <li><strong>Lirik Akurat:</strong> Teks lirik yang telah dikurasi dan diverifikasi.</li>
              <li><strong>Makna Lagu:</strong> Interpretasi dan cerita di balik setiap lagu untuk memberikan konteks yang lebih kaya.</li>
              <li><strong>Fakta Menarik:</strong> Informasi eksklusif tentang proses rekaman, inspirasi artis, dan pencapaian lagu.</li>
              <li><strong>Eksplorasi Mudah:</strong> Sistem pencarian yang cerdas untuk menemukan lagu berdasarkan lirik, judul, atau artis.</li>
            </ul>

            <h2 className="font-serif italic mt-8 text-2xl">Bergabunglah Bersama Kami</h2>
            <p>
              Kami mengundang Anda untuk terus menjelajahi katalog lagu kami, bernyanyi bersama teman, dan menemukan dimensi baru dari musik yang Anda cintai. Karena setiap lagu memiliki cerita, dan kami di sini untuk menceritakannya.
            </p>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}