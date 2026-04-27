import { useGetSettings } from "@workspace/api-client-react";

export type AdSlotName =
  | "header"
  | "home_after_hero"
  | "home_in_grid"
  | "song_top"
  | "song_after_lyrics"
  | "song_sidebar"
  | "song_bottom"
  | "footer";

const META: Record<AdSlotName, { label: string; size: string; height: string }> = {
  header: { label: "Header Banner", size: "728 × 90", height: "h-[90px]" },
  home_after_hero: { label: "Home — Setelah Hero", size: "Responsive", height: "h-[120px]" },
  home_in_grid: { label: "Home — Tengah Grid Lagu", size: "Responsive", height: "h-[100px]" },
  song_top: { label: "Lagu — Atas Konten", size: "Responsive", height: "h-[100px]" },
  song_after_lyrics: { label: "Lagu — Setelah Lirik", size: "300 × 250", height: "h-[250px]" },
  song_sidebar: { label: "Lagu — Sidebar", size: "300 × 250", height: "h-[250px]" },
  song_bottom: { label: "Lagu — Bawah", size: "Responsive", height: "h-[100px]" },
  footer: { label: "Footer Banner", size: "728 × 90", height: "h-[90px]" },
};

export function AdSlot({ name, className = "" }: { name: AdSlotName; className?: string }) {
  const { data: settings } = useGetSettings();
  const ads = settings?.ads;
  if (!ads || !ads.enabled) return null;

  const slot = ads.slots?.[name];
  if (!slot || !slot.enabled) return null;

  const meta = META[name];

  if (!ads.demoMode && slot.html && slot.html.trim().length > 0) {
    return (
      <div
        className={`ad-slot ad-slot-${name} my-4 flex justify-center ${className}`}
        data-ad-slot={name}
        dangerouslySetInnerHTML={{ __html: slot.html }}
      />
    );
  }

  // Demo placeholder
  return (
    <div
      className={`ad-slot ad-slot-demo my-4 ${className}`}
      data-ad-slot={name}
      data-demo="true"
    >
      <div
        className={`relative ${meta.height} w-full max-w-[728px] mx-auto rounded-lg border-2 border-dashed border-muted-foreground/30 bg-gradient-to-br from-muted/40 via-muted/60 to-muted/40 flex flex-col items-center justify-center text-center px-4 overflow-hidden`}
      >
        <div className="absolute top-2 left-3 text-[10px] uppercase tracking-widest font-semibold text-muted-foreground/70">
          Demo Iklan
        </div>
        <div className="text-sm font-semibold text-muted-foreground">{meta.label}</div>
        <div className="text-xs text-muted-foreground/70 mt-1">{meta.size}</div>
        <div className="absolute bottom-2 right-3 text-[10px] text-muted-foreground/50">
          slot: {name}
        </div>
      </div>
    </div>
  );
}
