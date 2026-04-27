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

export type IntegrationsConfig = {
  openaiApiKey: string;
  openaiBaseUrl: string;
  geniusApiKey: string;
  musixmatchApiKey: string;
};

export type AuthConfig = {
  adminPasswordHash: string;
};

export type SafetyConfig = {
  snippetMode: "off" | "auto" | "always";
  snippetMaxLines: number;
  noindexUnverified: boolean;
  dmcaContactEmail: string;
  dmcaContactName: string;
  autoTakedownOnRemoved: boolean;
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
  googleSiteVerification: string;
  googleAnalyticsId: string;
  googleTagManagerId: string;
  ads: AdsConfig;
  integrations: IntegrationsConfig;
  auth: AuthConfig;
  safety: SafetyConfig;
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
  googleSiteVerification: "",
  googleAnalyticsId: "",
  googleTagManagerId: "",
  ads: {
    enabled: true,
    demoMode: true,
    slots: defaultSlots,
  },
  integrations: {
    openaiApiKey: "",
    openaiBaseUrl: "",
    geniusApiKey: "",
    musixmatchApiKey: "",
  },
  auth: {
    adminPasswordHash: "",
  },
  safety: {
    snippetMode: "auto",
    snippetMaxLines: 8,
    noindexUnverified: true,
    dmcaContactEmail: "",
    dmcaContactName: "",
    autoTakedownOnRemoved: true,
  },
};

export function maskKey(value: string | undefined | null): string {
  if (!value) return "";
  if (value.length <= 8) return "********";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

export function isMaskedValue(value: string | undefined | null): boolean {
  if (!value) return false;
  return value.includes("...") && value.length < 30;
}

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

function normalizeIntegrations(input: unknown): IntegrationsConfig {
  const base = defaultSettings.integrations;
  if (!input || typeof input !== "object") return base;
  const i = input as Partial<IntegrationsConfig>;
  return {
    openaiApiKey: typeof i.openaiApiKey === "string" ? i.openaiApiKey : base.openaiApiKey,
    openaiBaseUrl: typeof i.openaiBaseUrl === "string" ? i.openaiBaseUrl : base.openaiBaseUrl,
    geniusApiKey: typeof i.geniusApiKey === "string" ? i.geniusApiKey : base.geniusApiKey,
    musixmatchApiKey: typeof i.musixmatchApiKey === "string" ? i.musixmatchApiKey : base.musixmatchApiKey,
  };
}

function normalizeAuth(input: unknown): AuthConfig {
  const base = defaultSettings.auth;
  if (!input || typeof input !== "object") return base;
  const a = input as Partial<AuthConfig>;
  return {
    adminPasswordHash:
      typeof a.adminPasswordHash === "string" ? a.adminPasswordHash : base.adminPasswordHash,
  };
}

function normalizeSafety(input: unknown): SafetyConfig {
  const base = defaultSettings.safety;
  if (!input || typeof input !== "object") return base;
  const s = input as Partial<SafetyConfig>;
  const mode = s.snippetMode;
  return {
    snippetMode:
      mode === "off" || mode === "auto" || mode === "always" ? mode : base.snippetMode,
    snippetMaxLines:
      typeof s.snippetMaxLines === "number" && Number.isFinite(s.snippetMaxLines)
        ? Math.max(1, Math.min(40, Math.floor(s.snippetMaxLines)))
        : base.snippetMaxLines,
    noindexUnverified:
      typeof s.noindexUnverified === "boolean" ? s.noindexUnverified : base.noindexUnverified,
    dmcaContactEmail:
      typeof s.dmcaContactEmail === "string" ? s.dmcaContactEmail : base.dmcaContactEmail,
    dmcaContactName:
      typeof s.dmcaContactName === "string" ? s.dmcaContactName : base.dmcaContactName,
    autoTakedownOnRemoved:
      typeof s.autoTakedownOnRemoved === "boolean"
        ? s.autoTakedownOnRemoved
        : base.autoTakedownOnRemoved,
  };
}

/**
 * Returns the raw settings object including unmasked secrets.
 * NEVER expose this directly to public/unauthenticated routes.
 */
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
      integrations: normalizeIntegrations(parsed.integrations),
      auth: normalizeAuth(parsed.auth),
      safety: normalizeSafety(parsed.safety),
    };
  } catch {
    return defaultSettings;
  }
}

/**
 * Returns settings with secret integration values masked. Safe for public exposure.
 * Also strips the auth block entirely (never expose hashes or anything in there).
 */
export function withMaskedIntegrations(s: AppSettings): Omit<AppSettings, "auth"> {
  const { auth: _auth, ...rest } = s;
  return {
    ...rest,
    integrations: {
      openaiApiKey: maskKey(s.integrations.openaiApiKey),
      openaiBaseUrl: s.integrations.openaiBaseUrl,
      geniusApiKey: maskKey(s.integrations.geniusApiKey),
      musixmatchApiKey: maskKey(s.integrations.musixmatchApiKey),
    },
  };
}

function reconcileIntegrations(
  current: IntegrationsConfig,
  incoming: Partial<IntegrationsConfig> | undefined,
): IntegrationsConfig {
  if (!incoming) return current;
  return {
    openaiApiKey:
      typeof incoming.openaiApiKey === "string" && !isMaskedValue(incoming.openaiApiKey)
        ? incoming.openaiApiKey
        : current.openaiApiKey,
    openaiBaseUrl:
      typeof incoming.openaiBaseUrl === "string" ? incoming.openaiBaseUrl : current.openaiBaseUrl,
    geniusApiKey:
      typeof incoming.geniusApiKey === "string" && !isMaskedValue(incoming.geniusApiKey)
        ? incoming.geniusApiKey
        : current.geniusApiKey,
    musixmatchApiKey:
      typeof incoming.musixmatchApiKey === "string" && !isMaskedValue(incoming.musixmatchApiKey)
        ? incoming.musixmatchApiKey
        : current.musixmatchApiKey,
  };
}

function reconcileAuth(current: AuthConfig, incoming: Partial<AuthConfig> | undefined): AuthConfig {
  if (!incoming) return current;
  return {
    adminPasswordHash:
      typeof incoming.adminPasswordHash === "string" && incoming.adminPasswordHash.length > 0
        ? incoming.adminPasswordHash
        : current.adminPasswordHash,
  };
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getSettings();
  const next: AppSettings = {
    ...current,
    ...patch,
    ads: patch.ads ? normalizeAds(patch.ads) : current.ads,
    integrations: reconcileIntegrations(current.integrations, patch.integrations),
    auth: reconcileAuth(current.auth, patch.auth),
    safety: patch.safety ? normalizeSafety({ ...current.safety, ...patch.safety }) : current.safety,
  };
  await db
    .insert(settingsTable)
    .values({ id: 1, data: JSON.stringify(next) })
    .onConflictDoUpdate({
      target: settingsTable.id,
      set: { data: JSON.stringify(next) },
    });
  applyIntegrationsToEnv(next.integrations);
  return next;
}

/**
 * Mirror integration values to process.env so libs that read from
 * env (OpenAI client) can use them. Only OpenAI keys are managed here now.
 */
export function applyIntegrationsToEnv(i: IntegrationsConfig, force = true): void {
  if (force || !process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
    if (i.openaiApiKey) process.env.AI_INTEGRATIONS_OPENAI_API_KEY = i.openaiApiKey;
  }
  if (force || !process.env.AI_INTEGRATIONS_OPENAI_BASE_URL) {
    if (i.openaiBaseUrl) process.env.AI_INTEGRATIONS_OPENAI_BASE_URL = i.openaiBaseUrl;
  }
}
