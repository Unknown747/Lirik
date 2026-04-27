import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export type AppSettings = {
  siteName: string;
  siteTagline: string;
  siteDescription: string;
  siteUrl: string;
  defaultLanguage: string;
  metaTitleTemplate: string;
  metaDescriptionTemplate: string;
  enableSchema: boolean;
  enableSitemap: boolean;
  enableCache: boolean;
  cacheTtlSeconds: number;
  enableLazyLoad: boolean;
  enableImageCompression: boolean;
  imageQuality: number;
  enableWebp: boolean;
  minifyAssets: boolean;
  preconnectGoogleFonts: boolean;
  enableMultilingual: boolean;
  enabledLanguages: string[];
  themeMode: "light" | "dark" | "auto";
  accentColor: string;
  adsenseEnabled: boolean;
  adsenseSlot: string;
};

export const defaultSettings: AppSettings = {
  siteName: "Lirik Nada",
  siteTagline: "Lirik Lagu Indonesia & Dunia",
  siteDescription:
    "Kumpulan lirik lagu Indonesia dan internasional terlengkap dengan fakta menarik dan makna lagu.",
  siteUrl: "https://liriknada.example.com",
  defaultLanguage: "id",
  metaTitleTemplate: "Lirik Lagu %title% - %artist% | Lengkap dengan Fakta",
  metaDescriptionTemplate:
    "Simak lirik lagu %title% dari %artist% lengkap beserta fakta dan maknanya. Update terbaru %year%.",
  enableSchema: true,
  enableSitemap: true,
  enableCache: true,
  cacheTtlSeconds: 3600,
  enableLazyLoad: true,
  enableImageCompression: true,
  imageQuality: 82,
  enableWebp: true,
  minifyAssets: true,
  preconnectGoogleFonts: true,
  enableMultilingual: true,
  enabledLanguages: ["id", "en"],
  themeMode: "auto",
  accentColor: "#7c3aed",
  adsenseEnabled: false,
  adsenseSlot: "",
};

export async function getSettings(): Promise<AppSettings> {
  const rows = await db.select().from(settingsTable).where(eq(settingsTable.id, 1)).limit(1);
  if (rows.length === 0) {
    await db
      .insert(settingsTable)
      .values({ id: 1, data: JSON.stringify(defaultSettings) })
      .onConflictDoNothing();
    return defaultSettings;
  }
  try {
    const parsed = JSON.parse(rows[0]!.data) as Partial<AppSettings>;
    return { ...defaultSettings, ...parsed };
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getSettings();
  const next: AppSettings = { ...current, ...patch };
  await db
    .insert(settingsTable)
    .values({ id: 1, data: JSON.stringify(next) })
    .onConflictDoUpdate({
      target: settingsTable.id,
      set: { data: JSON.stringify(next) },
    });
  return next;
}
