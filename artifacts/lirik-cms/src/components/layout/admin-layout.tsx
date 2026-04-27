import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Music,
  Settings,
  Menu,
  Globe,
  Sparkles,
  LogOut,
  MessageCircle,
  Inbox,
  FileSpreadsheet,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useLogout } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/songs", label: "Lagu", icon: Music },
  { href: "/admin/bulk-import", label: "Impor Massal", icon: Sparkles },
  { href: "/admin/comments", label: "Komentar", icon: MessageCircle },
  { href: "/admin/requests", label: "Request Lagu", icon: Inbox },
  { href: "/admin/dmca", label: "Laporan DMCA", icon: ShieldAlert },
  { href: "/admin/import-export", label: "Ekspor/Impor CSV", icon: FileSpreadsheet },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const logout = useLogout();

  const handleSignOut = async () => {
    try {
      await logout.mutateAsync();
    } catch {
      /* ignore */
    }
    setLocation("/admin/login");
  };

  const NavLinks = () => (
    <div className="flex flex-col gap-1 w-full">
      {NAV_ITEMS.map((item) => {
        const isActive = location === item.href || (location.startsWith(item.href) && item.href !== "/admin");
        return (
          <Link key={item.href} href={item.href}>
            <Button
              variant={isActive ? "secondary" : "ghost"}
              className={`w-full justify-start gap-2 ${isActive ? "font-semibold bg-primary/10 text-primary" : "text-muted-foreground"}`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Button>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] w-full bg-muted/20">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 flex-col border-r bg-card md:flex h-screen sticky top-0">
        <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
          <Link href="/admin" className="flex items-center gap-2 font-semibold text-lg italic font-serif">
            <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
              <Music className="h-4 w-4 not-italic" />
            </div>
            Lirik CMS
          </Link>
        </div>
        <ScrollArea className="flex-1">
          <div className="flex-1 p-4 lg:p-6">
            <NavLinks />
          </div>
        </ScrollArea>
        <div className="p-4 border-t mt-auto space-y-2">
          <div className="px-2 py-1.5 text-xs">
            <div className="font-medium truncate">Admin</div>
            <div className="text-muted-foreground truncate">Sesi aktif</div>
          </div>
          <Button variant="outline" className="w-full justify-start gap-2" asChild>
            <Link href="/">
              <Globe className="h-4 w-4" />
              Lihat Situs
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
            onClick={handleSignOut}
            disabled={logout.isPending}
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </Button>
        </div>
      </aside>

      {/* Mobile/Desktop Content Wrapper */}
      <div className="flex flex-col flex-1 w-full overflow-hidden">
        {/* Top Header */}
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6 sticky top-0 z-30">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
              <div className="flex items-center gap-2 font-semibold text-lg italic font-serif mb-6">
                <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
                  <Music className="h-4 w-4 not-italic" />
                </div>
                Lirik CMS
              </div>
              <NavLinks />
              <div className="mt-auto pt-4 space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2" asChild>
                  <Link href="/">
                    <Globe className="h-4 w-4" />
                    Lihat Situs
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
                  onClick={handleSignOut}
                  disabled={logout.isPending}
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </Button>
              </div>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            {/* Can add search here if needed */}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
