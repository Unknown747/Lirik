import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import { GenrePage, TagPage } from "@/pages/taxonomy";

// Admin Pages
import AdminLogin from "@/pages/admin/login";
import AdminSetup from "@/pages/admin/setup";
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
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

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
