import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

// Public pages — eager (Home for LCP, NotFound is tiny)
import Home from "@/pages/home";
import NotFound from "@/pages/not-found";

// Public pages — lazy
const Search = lazy(() => import("@/pages/search"));
const About = lazy(() => import("@/pages/about"));
const Privacy = lazy(() => import("@/pages/privacy"));
const Sitemap = lazy(() => import("@/pages/sitemap"));
const Dmca = lazy(() => import("@/pages/dmca"));
const ArtistDetail = lazy(() => import("@/pages/artist"));
const SongDetail = lazy(() => import("@/pages/song-detail"));
const GenrePage = lazy(() =>
  import("@/pages/taxonomy").then((m) => ({ default: m.GenrePage })),
);
const TagPage = lazy(() =>
  import("@/pages/taxonomy").then((m) => ({ default: m.TagPage })),
);

// Admin pages — lazy (heavy: Tiptap, Recharts, etc)
const AdminLogin = lazy(() => import("@/pages/admin/login"));
const AdminSetup = lazy(() => import("@/pages/admin/setup"));
const AdminDashboard = lazy(() => import("@/pages/admin/dashboard"));
const AdminSongs = lazy(() => import("@/pages/admin/songs"));
const SongEditor = lazy(() => import("@/pages/admin/song-editor"));
const AdminSettings = lazy(() => import("@/pages/admin/settings"));
const BulkImport = lazy(() => import("@/pages/admin/bulk-import"));
const AdminComments = lazy(() => import("@/pages/admin/comments"));
const AdminRequests = lazy(() => import("@/pages/admin/requests"));
const ImportExport = lazy(() => import("@/pages/admin/import-export"));
const AdminDmca = lazy(() => import("@/pages/admin/dmca"));

import { AdminGuard } from "@/components/admin-guard";

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function PageLoader() {
  return (
    <div className="flex min-h-[60dvh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/search" component={Search} />
        <Route path="/about" component={About} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/peta-situs" component={Sitemap} />
        <Route path="/dmca" component={Dmca} />
        <Route path="/artist/:slug" component={ArtistDetail} />
        <Route path="/genre/:slug" component={GenrePage} />
        <Route path="/tag/:slug" component={TagPage} />

        <Route path="/admin/login" component={AdminLogin} />
        <Route path="/admin/setup" component={AdminSetup} />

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
        <Route path="/admin/dmca">
          <AdminGuard><AdminDmca /></AdminGuard>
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
    </Suspense>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}

export default App;
