import { db, songsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildSlug(title: string, artist: string): string {
  return `${slugify(title)}-${slugify(artist)}`.replace(/^-|-$/g, "");
}

const samples = [
  {
    title: "Bunga Terakhir",
    artist: "Senandung Senja",
    year: 2024,
    genre: "Pop",
    language: "id",
    tags: ["balada", "cinta", "kerinduan"],
    facts: [
      "Lagu ini ditulis dalam waktu satu malam saat hujan deras di Bandung.",
      "Melodi gitarnya terinspirasi oleh musik folk era 70-an.",
      "Album Pelangi Sore terjual lebih dari 50.000 kopi digital di tahun pertama.",
    ],
    meaning:
      "Lagu ini bercerita tentang seseorang yang menyimpan cinta terakhirnya untuk orang yang telah pergi, dengan harapan suatu hari nanti akan kembali. Bunga menjadi simbol kesetiaan yang tidak lekang oleh waktu.",
    lyrics: `[Verse 1]
Di pagi yang dingin aku menulis surat
Tentang kita berdua yang tak pernah usai
Aku simpan satu bunga terakhir
Untuk hari ketika kau kembali

[Chorus]
Bunga terakhir untukmu, sayang
Tanda cintaku yang tak pernah hilang
Walau waktu memisahkan kita
Hatiku tetap di tempat yang sama

[Verse 2]
Hujan turun lagi sore ini
Mengingatkanku pada wajahmu
Aku percaya bunga ini akan mekar
Saat kau kembali ke pelukanku`,
  },
  {
    title: "Jakarta Tengah Malam",
    artist: "Lampu Kota",
    year: 2023,
    genre: "Indie",
    language: "id",
    tags: ["indie", "kota", "malam"],
    facts: [
      "Direkam langsung di studio kecil di kawasan Kemang, Jakarta Selatan.",
      "Video musiknya diambil dalam satu malam tanpa pemotongan.",
      "Menjadi soundtrack tidak resmi banyak kafe di Jakarta tahun 2023.",
    ],
    meaning:
      "Lagu ini menggambarkan kesepian dan keterasingan yang dirasakan banyak orang di tengah hingar-bingar Jakarta. Lirik sederhana tetapi menyentuh tentang menunggu sesuatu yang tidak pasti.",
    lyrics: `[Verse 1]
Lampu jalan menyala satu satu
Kopi dingin di pinggir trotoar
Aku menunggu hujan reda
Sambil menghitung mobil yang lewat

[Chorus]
Jakarta tengah malam
Kau dan aku dan kesepian
Jakarta tengah malam
Tak ada yang ingin pulang

[Verse 2]
Suara klakson dari kejauhan
Orang asing tersenyum sebentar
Aku menulis namamu di kaca berembun
Lalu menghapusnya pelan-pelan`,
  },
  {
    title: "Sajak Untuk Ibu",
    artist: "Rindu Pulang",
    year: 2025,
    genre: "Akustik",
    language: "id",
    tags: ["akustik", "keluarga", "ibu"],
    facts: [
      "Ditulis sebagai hadiah ulang tahun ke-60 ibu sang vokalis.",
      "Hanya menggunakan dua instrumen: gitar akustik dan vokal.",
      "Banyak ditampilkan dalam acara peringatan Hari Ibu di Indonesia.",
    ],
    meaning:
      "Sebuah ungkapan cinta dan rasa terima kasih seorang anak kepada ibunya. Lirik mengingatkan tentang kebaikan kecil seorang ibu yang sering kita lupakan namun selalu hadir di hati.",
    lyrics: `[Verse 1]
Ibu, malam ini hujan lagi
Aku ingat masakanmu di dapur
Suara doa yang kau bisikkan
Saat aku tertidur di pangkuanmu

[Chorus]
Terima kasih, Ibu
Atas semua yang tak pernah kau ucapkan
Terima kasih, Ibu
Aku pulang, aku pulang

[Verse 2]
Ibu, kini aku jauh dari rumah
Tapi suaramu tetap merdu di telinga
Setiap langkahku membawa namamu
Setiap doaku membawa wajahmu`,
  },
];

async function main() {
  for (const s of samples) {
    const slug = buildSlug(s.title, s.artist);
    const artistSlug = slugify(s.artist);
    const metaTitle = `Lirik Lagu ${s.title} - ${s.artist}`;
    const metaDescription = `Baca lirik lagu ${s.title} dari ${s.artist} lengkap dengan makna lagu, fakta menarik, dan informasi rilis.`;

    const existing = await db
      .select()
      .from(songsTable)
      .where(eq(songsTable.slug, slug))
      .limit(1);

    if (existing.length > 0) {
      console.log(`skip (exists): ${slug}`);
      continue;
    }

    await db.insert(songsTable).values({
      slug,
      title: s.title,
      artist: s.artist,
      artistSlug,
      year: s.year,
      genre: s.genre,
      lyrics: s.lyrics,
      meaning: s.meaning,
      facts: s.facts,
      tags: s.tags,
      language: s.language,
      status: "published",
      publishedAt: new Date(),
      metaTitle,
      metaDescription,
      focusKeyword: `lirik ${s.title.toLowerCase()}`,
      views: Math.floor(Math.random() * 500),
    });

    console.log(`inserted: ${slug}`);
  }

  console.log("done");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
