import { PublicLayout } from "@/components/layout/public-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Shield } from "lucide-react";
import { useGetSettings } from "@workspace/api-client-react";
import { useSeo } from "@/hooks/use-seo";
import { siteName } from "@/lib/seo";

export default function Privacy() {
  const { data: settings } = useGetSettings();
  useSeo({
    title: "Kebijakan Privasi",
    siteName: siteName(settings),
    description:
      "Kebijakan privasi Lirik CMS: bagaimana kami mengumpulkan, menggunakan, dan melindungi data pengunjung.",
    noindex: true,
  });
  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto py-12 space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex justify-center items-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-4">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight font-serif italic">Kebijakan Privasi</h1>
          <p className="text-xl text-muted-foreground">
            Bagaimana kami mengelola dan melindungi data Anda.
          </p>
        </div>

        <Card className="mt-8 border-none shadow-md">
          <CardContent className="p-8 prose prose-lg dark:prose-invert max-w-none">
            <p>Terakhir diperbarui: {new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            
            <h2 className="font-serif italic mt-8 text-2xl">1. Pengumpulan Informasi</h2>
            <p>
              Kami mengumpulkan informasi yang Anda berikan secara langsung kepada kami, seperti saat Anda membuat akun, berlangganan nawala, atau berkomunikasi dengan kami. Informasi ini mungkin termasuk nama, alamat email, dan data lain yang Anda pilih untuk diberikan.
            </p>
            
            <h2 className="font-serif italic mt-8 text-2xl">2. Penggunaan Informasi</h2>
            <p>Kami menggunakan informasi yang kami kumpulkan untuk:</p>
            <ul>
              <li>Menyediakan, memelihara, dan meningkatkan layanan kami.</li>
              <li>Memahami dan menganalisis bagaimana Anda menggunakan platform kami.</li>
              <li>Mengembangkan produk, layanan, fitur, dan fungsionalitas baru.</li>
              <li>Berkomunikasi dengan Anda, termasuk untuk layanan pelanggan dan pembaruan.</li>
            </ul>

            <h2 className="font-serif italic mt-8 text-2xl">3. Kuki (Cookies) dan Teknologi Pelacakan</h2>
            <p>
              Kami menggunakan kuki dan teknologi pelacakan serupa untuk melacak aktivitas di layanan kami dan menyimpan informasi tertentu. Anda dapat menginstruksikan peramban Anda untuk menolak semua kuki atau untuk menunjukkan kapan kuki sedang dikirim.
            </p>

            <h2 className="font-serif italic mt-8 text-2xl">4. Keamanan Data</h2>
            <p>
              Keamanan data Anda penting bagi kami, tetapi ingatlah bahwa tidak ada metode transmisi melalui Internet, atau metode penyimpanan elektronik yang 100% aman. Meskipun kami berusaha untuk menggunakan cara yang dapat diterima secara komersial untuk melindungi data pribadi Anda, kami tidak dapat menjamin keamanan mutlaknya.
            </p>

            <h2 className="font-serif italic mt-8 text-2xl">5. Tautan ke Situs Lain</h2>
            <p>
              Layanan kami mungkin berisi tautan ke situs lain yang tidak dioperasikan oleh kami. Jika Anda mengklik tautan pihak ketiga, Anda akan diarahkan ke situs pihak ketiga tersebut. Kami sangat menyarankan Anda untuk meninjau Kebijakan Privasi dari setiap situs yang Anda kunjungi.
            </p>

            <h2 className="font-serif italic mt-8 text-2xl">6. Perubahan Kebijakan Privasi Ini</h2>
            <p>
              Kami dapat memperbarui Kebijakan Privasi kami dari waktu ke waktu. Kami akan memberi tahu Anda tentang segala perubahan dengan memposting Kebijakan Privasi baru di halaman ini. Anda disarankan untuk meninjau Kebijakan Privasi ini secara berkala untuk mengetahui adanya perubahan.
            </p>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}