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

// Admin Pages
import AdminDashboard from "@/pages/admin/dashboard";
import AdminSongs from "@/pages/admin/songs";
import SongEditor from "@/pages/admin/song-editor";
import AdminSettings from "@/pages/admin/settings";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/search" component={Search} />
      <Route path="/about" component={About} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/sitemap.xml" component={Sitemap} />
      <Route path="/artist/:slug" component={ArtistDetail} />
      
      {/* Admin Routes */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/songs" component={AdminSongs} />
      <Route path="/admin/songs/new" component={SongEditor} />
      <Route path="/admin/songs/:id/edit" component={SongEditor} />
      <Route path="/admin/settings" component={AdminSettings} />
      
      {/* Catch-all for song detail */}
      <Route path="/:slug" component={SongDetail} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
