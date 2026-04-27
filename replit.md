# Lirik CMS

Lyrics CMS website ("Lirik CMS") in Bahasa Indonesia with SEO-friendly permalinks (`domain.com/judul-lagu-artis/`), AI auto-content generation, WYSIWYG editor, SEO settings (Rank Math-style), performance/cache settings, image compression, multi-language, scheduling, and a user-friendly admin.

## Architecture

Monorepo with pnpm workspaces.

### Artifacts

- `artifacts/lirik-cms` — React + Vite public site & admin (path `/`).
  - Public pages: Home, Search, Artist detail, Song detail (SEO permalink) with built-in **chord transposer** (auto-detects chord lines, +/- semitone, ♯/♭ toggle, capo hint), About, Privacy, Sitemap.
  - Admin pages: Dashboard, Songs list, Song editor (Tiptap WYSIWYG, AI generate, SEO panel, scheduling), Settings (General, SEO, Performance, Image, Language, Ads).
  - Tech: wouter routing, TanStack Query, react-hook-form + zod, Tiptap, Recharts, shadcn/ui, framer-motion.
- `artifacts/api-server` — Express API at `/api/*`. Routes: songs, artists, stats, sitemap (incl. `/sitemap.xml` + `/robots.txt`), taxonomy (genres/tags), settings, ai (lyrics + cover image, bulk-generate), storage (cover upload), community (comments + song-requests). Mutation routes guarded by Clerk via `requireAuth`.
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
- Settings stored in a single-row table id=1 with JSON config; defaults in `artifacts/api-server/src/lib/settings.ts`.
- AI: gpt-5.4 with `json_object` response_format for lyrics/info; gpt-image-1 1024x1024 for cover (returns data URL).
- No emojis in UI.

## Environment

- `DATABASE_URL` — Postgres (Replit-provisioned).
- `SESSION_SECRET` — already provided.
- `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` — provisioned via Replit AI Integrations.

## Common commands

- Typecheck all libs: `pnpm run typecheck:libs`.
- Typecheck api: `pnpm --filter @workspace/api-server run typecheck`.
- Push DB schema: `pnpm --filter @workspace/db run push`.
- Regenerate API zod + client after editing `lib/api-spec/openapi.yaml`: `pnpm --filter @workspace/api-spec run codegen`.
