import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";
import { AiGenerateLyricsBody, AiGenerateCoverBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.post("/ai/generate-lyrics", requireAuth, async (req, res) => {
  const body = AiGenerateLyricsBody.parse(req.body);
  const language = body.language ?? "id";
  const year = body.year ?? new Date().getFullYear();
  const genre = body.genre ?? "";

  const systemPrompt = `Anda adalah asisten ahli SEO yang membuat konten lirik lagu untuk situs CMS lirik bahasa Indonesia. WAJIB membalas dengan JSON sesuai skema yang diminta. Tidak menambahkan teks di luar JSON.`;

  const userPrompt = `Buatkan konten lirik lagu untuk website Lirik Lagu.
Judul lagu: ${body.title}
Nama artis: ${body.artist}
Tahun rilis: ${body.year ?? "(perkirakan)"}
Genre: ${genre || "(perkirakan)"}
Bahasa konten: ${language}

Kembalikan JSON dengan kunci berikut (semua wajib):
- "title": judul lagu (string)
- "artist": nama artis (string)
- "year": tahun rilis (number atau null)
- "lyrics": HTML lirik lagu. Tulis setiap bait dalam tag <p>. Jangan tambahkan h1/h2 di sini. Pastikan akurat dengan lirik resmi sebisa mungkin; jika ragu, tulis lirik yang masuk akal dan tandai dengan <em>(perkiraan)</em> di awal bait yang ragu.
- "facts": array minimal 2 fakta singkat menarik tentang lagu (string).
- "meaning": satu kalimat ringkas yang menjelaskan makna lagu.
- "metaTitle": meta title 50-60 karakter dengan format "Lirik Lagu ${body.title} - ${body.artist} | Lengkap dengan Fakta".
- "metaDescription": meta description 120-155 karakter dengan format "Simak lirik lagu ${body.title} dari ${body.artist} lengkap beserta fakta dan maknanya. Update terbaru ${year}.".
- "tags": array berisi: nama artis, judul lagu, "lirik lagu", genre, dan tahun rilis.
- "focusKeyword": kata kunci utama, contoh "lirik ${body.title.toLowerCase()} ${body.artist.toLowerCase()}".
- "coverAlt": alt text untuk gambar cover, contoh "Cover lagu ${body.title} oleh ${body.artist}".

Hanya keluarkan JSON valid, tanpa code fence.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 4096,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(content);
  } catch {
    parsed = {};
  }

  const result = {
    title: typeof parsed.title === "string" ? parsed.title : body.title,
    artist: typeof parsed.artist === "string" ? parsed.artist : body.artist,
    year:
      typeof parsed.year === "number"
        ? parsed.year
        : body.year ?? null,
    lyrics: typeof parsed.lyrics === "string" ? parsed.lyrics : "<p>(Konten belum tersedia)</p>",
    facts: Array.isArray(parsed.facts)
      ? (parsed.facts as unknown[]).filter((x) => typeof x === "string").map((x) => x as string)
      : [],
    meaning: typeof parsed.meaning === "string" ? parsed.meaning : "",
    metaTitle:
      typeof parsed.metaTitle === "string"
        ? parsed.metaTitle
        : `Lirik Lagu ${body.title} - ${body.artist} | Lengkap`,
    metaDescription:
      typeof parsed.metaDescription === "string"
        ? parsed.metaDescription
        : `Simak lirik lagu ${body.title} dari ${body.artist} lengkap beserta fakta dan maknanya.`,
    tags: Array.isArray(parsed.tags)
      ? (parsed.tags as unknown[]).filter((x) => typeof x === "string").map((x) => x as string)
      : [body.artist, body.title, "lirik lagu"],
    focusKeyword:
      typeof parsed.focusKeyword === "string"
        ? parsed.focusKeyword
        : `lirik ${body.title.toLowerCase()} ${body.artist.toLowerCase()}`,
    coverAlt:
      typeof parsed.coverAlt === "string"
        ? parsed.coverAlt
        : `Cover lagu ${body.title} oleh ${body.artist}`,
  };

  res.json(result);
});

router.post("/ai/generate-cover", requireAuth, async (req, res) => {
  const body = AiGenerateCoverBody.parse(req.body);
  const prompt = `Cover album art untuk lagu "${body.title}" oleh ${body.artist}${
    body.genre ? ` dengan genre ${body.genre}` : ""
  }. Komposisi modern, ilustrasi atistik, warna kaya, fokus utama jelas, tanpa teks atau tipografi. Bergaya artwork single musik profesional.`;
  const buffer = await generateImageBuffer(prompt, "1024x1024");
  const dataUrl = `data:image/png;base64,${buffer.toString("base64")}`;
  res.json({ dataUrl });
});

export default router;
