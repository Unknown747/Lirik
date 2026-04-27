import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export type AdSlotConfig = {
  enabled: boolean;
  html: string;
};

export const AD_SLOT_NAMES = [
  "header",
  "home_after_hero",
  "home_in_grid",
  "song_top",
  "song_after_lyrics",
  "song_sidebar",
  "song_bottom",
  "footer",
] as const;

export type AdSlotName = (typeof AD_SLOT_NAMES)[number];

export type AdsConfig = {
  enabled: boolean;
  demoMode: boolean;
  slots: Record<string, AdSlotConfig>;
};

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
  ads: AdsConfig;
};

const defaultSlots: Record<string, AdSlotConfig> = AD_SLOT_NAMES.reduce(
  (acc, name) => {
    acc[name] = { enabled: true, html: "" };
    return acc;
  },
  {} as Record<string, AdSlotConfig>,
);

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
  ads: {
    enabled: true,
    demoMode: true,
    slots: defaultSlots,
  },
};

function normalizeAds(input: unknown): AdsConfig {
  const base = defaultSettings.ads;
  if (!input || typeof input !== "object") return base;
  const incoming = input as Partial<AdsConfig>;
  const slots: Record<string, AdSlotConfig> = { ...base.slots };
  if (incoming.slots && typeof incoming.slots === "object") {
    for (const key of AD_SLOT_NAMES) {
      const v = (incoming.slots as Record<string, Partial<AdSlotConfig>>)[key];
      slots[key] = {
        enabled: typeof v?.enabled === "boolean" ? v.enabled : base.slots[key]!.enabled,
        html: typeof v?.html === "string" ? v.html : base.slots[key]!.html,
      };
    }
  }
  return {
    enabled: typeof incoming.enabled === "boolean" ? incoming.enabled : base.enabled,
    demoMode: typeof incoming.demoMode === "boolean" ? incoming.demoMode : base.demoMode,
    slots,
  };
}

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
    return {
      ...defaultSettings,
      ...parsed,
      ads: normalizeAds(parsed.ads),
    };
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getSettings();
  const next: AppSettings = {
    ...current,
    ...patch,
    ads: patch.ads ? normalizeAds(patch.ads) : current.ads,
  };
  await db
    .insert(settingsTable)
    .values({ id: 1, data: JSON.stringify(next) })
    .onConflictDoUpdate({
      target: settingsTable.id,
      set: { data: JSON.stringify(next) },
    });
  return next;
}
