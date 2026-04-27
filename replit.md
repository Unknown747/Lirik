# Lirik CMS

Lyrics CMS website ("Lirik CMS") in Bahasa Indonesia with SEO-friendly permalinks (`domain.com/judul-lagu-artis/`), AI auto-content generation, WYSIWYG editor, SEO settings (Rank Math-style), performance/cache settings, image compression, multi-language, scheduling, and a user-friendly admin.

## Architecture

Monorepo with pnpm workspaces.

### Artifacts

- `artifacts/lirik-cms` — React + Vite public site & admin (path `/`).
  - Public pages: Home, Search, Artist detail, Song detail (SEO permalink) with built-in **chord transposer** (auto-detects chord lines, +/- semitone, ♯/♭ toggle, capo hint), About, Privacy, Sitemap.
  - Admin pages: Login, Setup (first-boot), Dashboard, Songs list, Song editor (Tiptap WYSIWYG, AI generate, SEO panel, scheduling), Settings (General, SEO, Performance, Image, Language, Ads, **API Keys**, **Akun/change password**).
  - Tech: wouter routing, TanStack Query, react-hook-form + zod, Tiptap, Recharts, shadcn/ui, framer-motion.
- `artifacts/api-server` — Express API at `/api/*`. Routes: songs, artists, stats, sitemap (incl. `/sitemap.xml` + `/robots.txt`), taxonomy (genres/tags), settings, ai (lyrics + cover image, bulk-generate), storage (cover upload), community (comments + song-requests), auth (status/setup/login/logout/change-password), lyrics (`POST /lyrics/fetch` — fetches from Genius/Musixmatch/lyrics.ovh). Mutation routes guarded by simple-password auth via `requireAuth` (signed cookie `lirik_admin`).
- `artifacts/mockup-sandbox` — internal canvas/mockup playground.

### Libraries

- `lib/db` — Drizzle ORM + Postgres. Schema: `songs`, `settings`, `community` (`comments`, `song_requests`). Run `pnpm --filter @workspace/db run push` after schema changes.
- `lib/api-spec` — OpenAPI spec, single source of truth for the API.
- `lib/api-zod` — generated zod request/response validators.
- `lib/api-client-react` — generated typed React Query hooks.
- `lib/integrations-openai-ai-server` — OpenAI integration via Replit AI Integrations proxy. Uses env vars `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY`.

### Scripts

- `scripts/src/seed-songs.ts` — seed sample lyrics. Run: `pnpm --filter @workspace/scripts exec tsx ./src/seed-songs.ts`.

## Key conventions

- All public copy is in Bahasa Indonesia.
- Song slug format: `judul-lagu-artis` via `buildSongSlug(title, artist)`. Uniqueness is enforced server-side with `-2`, `-3` suffixes.
- Wouter route ordering matters: `/admin/*`, `/search`, `/artist/:slug`, `/about`, `/privacy`, `/sitemap` MUST come before the catch-all `/:slug` for song detail.
- Settings stored in a single-row table id=1 with JSON config; defaults in `artifacts/api-server/src/lib/settings.ts`. Includes `integrations` block (`openaiApiKey`, `openaiBaseUrl`, `geniusApiKey`, `musixmatchApiKey`) and `auth` block (`adminPasswordHash` — scrypt). Both are stripped/masked on GET, and PUTs containing masked values keep the existing value. OpenAI keys take effect immediately because the lib client is a lazy proxy in `lib/integrations-openai-ai-server/src/client.ts`.
- VPS deployment: `INSTALL.md` (Bahasa) + `scripts/install.sh` (idempotent installer for Ubuntu/Debian — installs Node 20/pnpm/Postgres/PM2, creates DB, generates `.env`, builds, starts PM2 services `lirik-api` + `lirik-web`, optional nginx + Let's Encrypt). `.env.example` ships at repo root.
- Ad system: settings.ads = { enabled, demoMode, slots[name] = { enabled, html } }. 8 named slots (header, home_after_hero, home_in_grid, song_top, song_after_lyrics, song_sidebar, song_bottom, footer). `<AdSlot name="..." />` reads settings; renders demo placeholder when demoMode is on, otherwise injects raw HTML.
- Public read endpoints set Cache-Control via `publicCache(maxAge, swr)` middleware.
- Auth: single-admin password (no Clerk). `lib/auth.ts` does scrypt password hash + HMAC-SHA256 signed session cookie `lirik_admin` (30-day) using `SESSION_SECRET`. `requireAuth` reads/verifies the cookie. Routes: `GET /api/auth/status`, `POST /api/auth/setup` (one-time, only when no admin yet), `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/change-password`. Frontend hooks in `artifacts/lirik-cms/src/lib/auth.ts`. First-boot flow: visiting `/admin` while no admin exists → redirect to `/admin/setup`; once set → `/admin/login`; once signed in → `/admin`.
- AI: gpt-5.4 with `json_object` response_format for lyrics/info; gpt-image-1 1024x1024 for cover (returns data URL).
- SEO: `hooks/use-seo.ts` is the single entry point for per-page meta. Supports title, description, image, url, canonical (auto-derived from `window.location` minus query/hash), type, keywords, siteName (auto-appended to title), twitterHandle, noindex, and `jsonLd` (single object or array). All managed tags use `data-seo-managed="true"` flag for idempotent replacement; JSON-LD scripts are cleared+reinjected each render. Helpers in `lib/seo.ts`: `siteOrigin/siteName/pageUrl`, `buildBreadcrumbJsonLd`, `buildOrganizationJsonLd`, `buildWebSiteJsonLd` (with SearchAction), `buildMusicGroupJsonLd`, `buildSongJsonLd` (with url, inLanguage, genre, year, keywords, composer-URL), `buildFaqJsonLd`, `buildCollectionPageJsonLd`. Search and Privacy pages set `noindex: true`. Home emits WebSite + Organization JSON-LD; Artist emits MusicGroup + Breadcrumb; Song emits MusicComposition + Breadcrumb + FAQPage; Taxonomy emits CollectionPage + Breadcrumb.
- SEO (Advanced): Song detail page auto-generates FAQPage schema from `meaning` + `facts` fields. Cover image gets `fetchpriority="high"` + `<link rel="preload">` for LCP optimization. "Pencarian Terkait" section shows links to songs with same artist/genre/tags (internal linking). Song JSON-LD now includes `url`, `inLanguage`, `genre`, `dateCreated`, `keywords`, and composer URL.
- SEO (Analytics): Settings has 3 new fields: `googleSiteVerification` (injects `<meta name="google-site-verification">`), `googleAnalyticsId` (injects gtag.js for GA4), `googleTagManagerId` (injects GTM script). All injected via `public-layout.tsx` on first load. Admin Settings → SEO tab has input fields for all three.
- SEO (Site identity): `public-layout.tsx` uses `settings.siteName` for logo text and `settings.siteTagline` for footer description (dynamic, from DB settings).
- Internal Linking: `GET /api/songs/link-map` returns all published songs `{slug, title, artist, artistSlug, genre, tags}` for building "Pencarian Terkait" sections. Cached 10min/30min.
- Bug fix: `/api/stats` `publishedCount`, `draftCount`, `scheduledCount` were returning `null` when no songs; now returns `0` using `coalesce()`.
- Performance: Admin pages and most public pages are lazy-loaded via `React.lazy` + `Suspense` in `App.tsx` (Home stays eager for LCP). API server uses `compression` middleware (threshold 512 bytes) for gzip on all responses.
- No emojis in UI.

## Environment

- `DATABASE_URL` — Postgres (Replit-provisioned).
- `SESSION_SECRET` — required for signing admin session cookie. If missing/short, server logs a warning and falls back to a dev-only secret (sessions invalidate on each restart).
- `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` — provisioned via Replit AI Integrations (or set in panel).

## Common commands

- Typecheck all libs: `pnpm run typecheck:libs`.
- Typecheck api: `pnpm --filter @workspace/api-server run typecheck`.
- Push DB schema: `pnpm --filter @workspace/db run push`.
- Regenerate API zod + client after editing `lib/api-spec/openapi.yaml`: `pnpm --filter @workspace/api-spec run codegen`.
