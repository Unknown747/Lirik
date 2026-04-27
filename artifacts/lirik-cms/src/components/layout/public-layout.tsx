import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Search, Music, Menu, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStatus } from "@/lib/auth";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AdSlot } from "@/components/ad-slot";
import { useGetSettings } from "@workspace/api-client-react";

const SCRIPT_FLAG = "data-lirik-inject";

function injectScript(id: string, src: string, attrs?: Record<string, string>) {
  if (document.getElementById(id)) return;
  const s = document.createElement("script");
  s.id = id;
  s.src = src;
  s.async = true;
  s.setAttribute(SCRIPT_FLAG, "true");
  if (attrs) Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
  document.head.appendChild(s);
}

function injectInlineScript(id: string, content: string) {
  if (document.getElementById(id)) return;
  const s = document.createElement("script");
  s.id = id;
  s.setAttribute(SCRIPT_FLAG, "true");
  s.textContent = content;
  document.head.appendChild(s);
}

function upsertMetaName(name: string, content: string) {
  let el = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("name", name);
    el.setAttribute(SCRIPT_FLAG, "true");
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const { data: authStatus } = useAuthStatus();
  const { data: settings } = useGetSettings();

  const siteNameText = settings?.siteName || "Lirik";
  const gaId = (settings as any)?.googleAnalyticsId as string | undefined;
  const gtmId = (settings as any)?.googleTagManagerId as string | undefined;
  const verif = (settings as any)?.googleSiteVerification as string | undefined;

  useEffect(() => {
    if (verif) {
      upsertMetaName("google-site-verification", verif);
    }
  }, [verif]);

  useEffect(() => {
    if (gtmId && gtmId.startsWith("GTM-")) {
      injectScript("gtm-script", `https://www.googletagmanager.com/gtm.js?id=${gtmId}`, { async: "true" });
      injectInlineScript("gtm-init", `window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`);
      return;
    }
    if (gaId && gaId.startsWith("G-")) {
      injectScript("ga-script", `https://www.googletagmanager.com/gtag/js?id=${gaId}`);
      injectInlineScript("ga-init", `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`);
    }
  }, [gaId, gtmId]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const q = formData.get("q");
    if (q) {
      setLocation(`/search?q=${encodeURIComponent(q.toString())}`);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background font-sans">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6 max-w-6xl mx-auto">
          <div className="flex items-center gap-2">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] sm:w-[400px]">
                <nav className="flex flex-col gap-4 mt-8">
                  <Link href="/" className="text-lg font-medium">Beranda</Link>
                  <Link href="/about" className="text-lg font-medium">Tentang Kami</Link>
                  <Link href="/privacy" className="text-lg font-medium">Privasi</Link>
                </nav>
              </SheetContent>
            </Sheet>

            <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
              <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
                <Music className="h-5 w-5" />
              </div>
              <span className="font-bold text-xl tracking-tight hidden sm:inline-block font-serif italic">{siteNameText}</span>
            </Link>
          </div>

          <div className="flex-1 max-w-md px-4 mx-auto hidden md:block">
            <form onSubmit={handleSearch} className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <input
                type="search"
                name="q"
                placeholder="Cari lirik lagu atau artis..."
                className="w-full h-10 bg-muted/50 border-transparent focus:bg-background focus:border-primary rounded-full pl-10 pr-4 text-sm transition-all outline-none ring-0 shadow-none focus:ring-2 focus:ring-primary/20"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {authStatus?.signedIn && (
              <Button variant="outline" size="sm" asChild className="hidden md:inline-flex">
                <Link href="/admin">
                  <LayoutDashboard className="h-4 w-4 mr-1.5" />
                  Admin
                </Link>
              </Button>
            )}
          </div>
        </div>
        
        {/* Mobile Search */}
        <div className="p-3 border-t bg-muted/30 md:hidden">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              name="q"
              placeholder="Cari lirik lagu..."
              className="w-full h-10 bg-background border rounded-full pl-10 pr-4 text-sm focus:border-primary outline-none"
            />
          </form>
        </div>
      </header>

      <div className="w-full max-w-6xl mx-auto px-4 md:px-6 pt-3">
        <AdSlot name="header" />
      </div>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10">
        {children}
      </main>

      <div className="w-full max-w-6xl mx-auto px-4 md:px-6 pb-3">
        <AdSlot name="footer" />
      </div>

      <footer className="border-t bg-muted/20 mt-auto">
        <div className="container max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
                  <Music className="h-5 w-5" />
                </div>
                <span className="font-bold text-xl tracking-tight font-serif italic">{siteNameText}</span>
              </Link>
              <p className="text-muted-foreground text-sm max-w-xs leading-relaxed">
                {settings?.siteTagline || "Tempat terbaik untuk menemukan lirik lagu Indonesia dan mancanegara. Menyanyi bersama jadi lebih mudah."}
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Tautan</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/" className="hover:text-primary transition-colors">Beranda</Link></li>
                <li><Link href="/peta-situs" className="hover:text-primary transition-colors">Peta Situs</Link></li>
                <li><Link href="/about" className="hover:text-primary transition-colors">Tentang Kami</Link></li>
                <li><Link href="/privacy" className="hover:text-primary transition-colors">Kebijakan Privasi</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Lainnya</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/admin" className="hover:text-primary transition-colors">Admin CMS</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground flex flex-col md:flex-row justify-between items-center gap-4">
            <p>&copy; {new Date().getFullYear()} {siteNameText}. Hak Cipta Dilindungi.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}