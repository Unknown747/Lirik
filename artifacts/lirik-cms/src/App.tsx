import { useEffect, useRef } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, useClerk } from "@clerk/react";
import { shadcn } from "@clerk/themes";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// Public Pages
import Home from "@/pages/home";
import Search from "@/pages/search";
import About from "@/pages/about";
import Privacy from "@/pages/privacy";
import Sitemap from "@/pages/sitemap";
import ArtistDetail from "@/pages/artist";
import SongDetail from "@/pages/song-detail";
import SignInPage from "@/pages/sign-in";
import SignUpPage from "@/pages/sign-up";
import { GenrePage, TagPage } from "@/pages/taxonomy";

// Admin Pages
import AdminDashboard from "@/pages/admin/dashboard";
import AdminSongs from "@/pages/admin/songs";
import SongEditor from "@/pages/admin/song-editor";
import AdminSettings from "@/pages/admin/settings";
import BulkImport from "@/pages/admin/bulk-import";
import AdminComments from "@/pages/admin/comments";
import AdminRequests from "@/pages/admin/requests";
import ImportExport from "@/pages/admin/import-export";

import { AdminGuard } from "@/components/admin-guard";

const queryClient = new QueryClient();
const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL as string | undefined;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: typeof window !== "undefined" ? `${window.location.origin}${basePath}/logo.svg` : undefined,
  },
  variables: {
    colorPrimary: "hsl(24 95% 53%)",
    colorForeground: "hsl(24 10% 12%)",
    colorMutedForeground: "hsl(24 6% 40%)",
    colorDanger: "hsl(0 84% 60%)",
    colorBackground: "hsl(40 33% 99%)",
    colorInput: "hsl(40 33% 99%)",
    colorInputForeground: "hsl(24 10% 12%)",
    colorNeutral: "hsl(24 10% 86%)",
    fontFamily: "Inter, system-ui, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-lg border border-border",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-foreground text-2xl font-bold",
    headerSubtitle: "text-muted-foreground",
    socialButtonsBlockButtonText: "text-foreground",
    formFieldLabel: "text-foreground font-medium",
    footerActionLink: "text-primary hover:underline",
    footerActionText: "text-muted-foreground",
    dividerText: "text-muted-foreground",
    identityPreviewEditButton: "text-primary",
    formFieldSuccessText: "text-emerald-600",
    alertText: "text-destructive",
    logoBox: "flex justify-center mb-2",
    logoImage: "h-10 w-10",
    socialButtonsBlockButton: "border border-border hover:bg-muted",
    formButtonPrimary: "bg-primary hover:bg-primary/90 text-primary-foreground",
    formFieldInput: "border-border bg-background text-foreground",
    footerAction: "",
    dividerLine: "bg-border",
    alert: "border-destructive/30 bg-destructive/10",
    otpCodeFieldInput: "border-border bg-background",
    formFieldRow: "",
    main: "",
  },
};

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/search" component={Search} />
      <Route path="/about" component={About} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/peta-situs" component={Sitemap} />
      <Route path="/artist/:slug" component={ArtistDetail} />
      <Route path="/genre/:slug" component={GenrePage} />
      <Route path="/tag/:slug" component={TagPage} />

      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />

      <Route path="/admin">
        <AdminGuard><AdminDashboard /></AdminGuard>
      </Route>
      <Route path="/admin/songs">
        <AdminGuard><AdminSongs /></AdminGuard>
      </Route>
      <Route path="/admin/songs/new">
        <AdminGuard><SongEditor /></AdminGuard>
      </Route>
      <Route path="/admin/songs/:id/edit">
        <AdminGuard><SongEditor /></AdminGuard>
      </Route>
      <Route path="/admin/bulk-import">
        <AdminGuard><BulkImport /></AdminGuard>
      </Route>
      <Route path="/admin/comments">
        <AdminGuard><AdminComments /></AdminGuard>
      </Route>
      <Route path="/admin/requests">
        <AdminGuard><AdminRequests /></AdminGuard>
      </Route>
      <Route path="/admin/import-export">
        <AdminGuard><ImportExport /></AdminGuard>
      </Route>
      <Route path="/admin/settings">
        <AdminGuard><AdminSettings /></AdminGuard>
      </Route>

      {/* Catch-all for song detail */}
      <Route path="/:slug" component={SongDetail} />

      <Route component={NotFound} />
    </Switch>
  );
}

function ClerkWithRoutes() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey!}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Selamat datang kembali",
            subtitle: "Masuk untuk mengelola Lirik CMS",
          },
        },
        signUp: {
          start: {
            title: "Buat akun admin",
            subtitle: "Daftar untuk mulai mengelola lirik",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkWithRoutes />
    </WouterRouter>
  );
}

export default App;
