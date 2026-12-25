# uvusta

A quiet home for video edits and the techniques behind them.

This is the Next.js app. The original Claude Design prototype lives in
[`prototype/`](prototype/) as the visual reference, and the UI is a pixel-for-pixel port
of it (checked by `npm run test:visual`). Plans: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/SCHEMA.md](docs/SCHEMA.md).

**Phase 1:** Google sign-in, profiles, onboarding answers, settings per account.

**Phase 2:** the core loop. Upload a video (Mux) or import a YouTube or Vimeo link, add
markers and techniques, publish; the feed and edit page show real edits.

**Phase 3 (this branch):** feed, browse and search. The home feed is ranked by your
onboarding topics, the people you follow and recency, and pages in as you scroll. The
browse tabs, Filter panel, top-bar search (with suggestions) and colour search all run
real queries. Boards, likes and the Follow button are still the prototype's sample data.
How it works: [docs/SCHEMA.md §5](docs/SCHEMA.md#5-search-searchedits-built-in-phase-3).

## Quick start (no backend)

```bash
npm install
npm run dev        # http://localhost:3000
```

Needs Node 20.9+. With no Supabase settings the app runs signed out: onboarding works
locally but saves nothing, sign-in is switched off, and the feed and search run over
the prototype's sample edits.

## Set up Supabase and Google sign-in

### 1. Supabase project
1. Create a project at [supabase.com](https://supabase.com).
2. Copy `.env.example` to `.env.local`, then fill in `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API).
3. Apply the migrations:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   This creates `profiles`, `topics`, `topic_picks`, the `avatars` storage bucket,
   the row-level security policies and the sign-up trigger, plus the core loop:
   `videos`, `edits`, `markers`, `drafts`, the technique and category taxonomy and
   the `publish_draft` function, and search: full-text and trigram indexes, colours in
   CIELAB, `follows`, and the `search_edits` ranking function. It enables the `pg_trgm`,
   `cube` and `unaccent` extensions (all available on Supabase).
   On an existing project, `npx supabase db push` applies only the new migrations and
   indexes the edits already there.
4. Copy the **service_role** key into `SUPABASE_SERVICE_ROLE_KEY`. It is server-only:
   the upload, import and webhook routes use it to create and update videos.

### 2. Google OAuth client
1. In [Google Cloud Console](https://console.cloud.google.com/), set up the
   **OAuth consent screen**: app name, support email, and your domain once you have one.
2. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID →
   Web application**.
3. Under **Authorised redirect URIs**, add the Supabase callback (not the app's):
   `https://<your-project-ref>.supabase.co/auth/v1/callback`
   (and `http://127.0.0.1:54321/auth/v1/callback` if you run Supabase locally).
4. Under **Authorised JavaScript origins**, add `http://localhost:3000` and your
   production origin.
5. Copy the client ID and client secret.

### 3. Enable Google in Supabase
**Authentication → Sign In / Providers → Google**: turn it on, paste the client ID and
secret, save. Leave the other providers off. Email sign-in isn't used, so you can turn it
off on the same page.

### 4. Site URL and redirect URLs
**Authentication → URL Configuration**:

| Setting | Value |
|---|---|
| Site URL | your production origin, e.g. `https://uvusta.app` (use `http://localhost:3000` until you have one) |
| Redirect URLs | `http://localhost:3000/auth/callback` |
|  | `https://<production-domain>/auth/callback` |
|  | `https://*-<your-vercel-team>.vercel.app/auth/callback` (preview deploys) |

### 5. Mux (video uploads)
Without Mux settings, uploads return "unavailable"; YouTube and Vimeo link imports
(which only need the service-role key) and everything else still work.
1. Create an environment at [mux.com](https://mux.com), then **Settings → Access
   Tokens → Generate new token** with Mux Video read + write. Put the pair in
   `MUX_TOKEN_ID` and `MUX_TOKEN_SECRET`.
2. **Settings → Webhooks → Create new webhook** pointing at
   `https://<your-domain>/api/webhooks/mux`, and copy its signing secret into
   `MUX_WEBHOOK_SECRET`. The route rejects unsigned requests with 400.
3. For local development, expose port 3000 with a tunnel (for example
   `npx localtunnel --port 3000` or `ngrok http 3000`) and add a second webhook for
   that URL in a separate Mux development environment.

The webhook handles `video.upload.asset_created`, `video.asset.ready`,
`video.asset.errored`, `video.upload.errored` and `video.upload.cancelled`. Assets
are public-playback, and our `videos.id` is sent as the passthrough so events find
their row. Videos over 10 minutes are deleted from Mux and marked failed.

Limits (`lib/limits.ts`, also enforced in the database): 500 MB per file, MP4 / MOV /
WebM, 10 minutes per edit, 20 new videos per person per day, 50 markers per edit.

### 6. Production env vars (Vercel)
Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
`NEXT_PUBLIC_SITE_URL` for the Production and Preview environments, plus the
server-only `SUPABASE_SERVICE_ROLE_KEY`, `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET` and
`MUX_WEBHOOK_SECRET`.

### Running Supabase locally instead (optional, needs Docker)
```bash
cp .env.example supabase/.env   # keep only the two SUPABASE_AUTH_EXTERNAL_GOOGLE_* lines, filled in
npx supabase start              # prints the local URL and anon key for .env.local
npx supabase db reset           # re-applies all migrations
```
Local auth settings are in `supabase/config.jsonc`: Google on, email off, redirects to
`http://localhost:3000/auth/callback`.

## How sign-in works
- Signed-out visitors can browse everything. Liking, saving, following, creating and
  opening boards show a "Sign in with Google" prompt. `/new` and `/saved` redirect to
  it (`proxy.ts`).
- **Get started** on the intro asks signed-out visitors to sign in first, then continues
  with the questions, with the name prefilled from Google. The answers (name, @handle,
  role, studio, topics) save to the account at the last step.
- **I'll explore on my own** skips onboarding and remembers that on the device (the
  `uv-intro` cookie). **Replay intro** in Settings runs it again and updates the
  answers.
- The profile is created at sign-up by a database trigger, with the Google name and
  photo and a unique handle. People can upload their own photo in Settings.
- Theme and page transitions save to the account when signed in, and to localStorage
  when signed out.
- Auth code is in `lib/auth/*`. To add a provider, enable it in Supabase and add it to
  `lib/auth/providers.ts`, plus an icon in `components/uv/auth/ProviderIcon.tsx`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server on :3000 |
| `npm run build` / `npm start` | production build / serve it |
| `npm run lint` · `npm run typecheck` | ESLint · TypeScript |
| `npm test` | unit, database (migrations + RLS in PGlite, no Docker) and UI flow tests |
| `npm run test:visual` | pixel diff against the prototype. Run `npm run prototype` (:5173) and `npm run dev` (:3000) first |
| `npm run prototype` | the original prototype on :5173 |
| `npm run db:new <name>` · `db:push` · `db:reset` | Supabase migrations |

## Layout
```
app/                    routes: [[...slug]] (all screens), auth/callback, auth/signout,
                        api/uploads, api/import, api/webhooks/mux
components/uv/          the app: legacy/ (ported prototype template + logic), auth/ (new UI)
lib/auth/               providers, redirects, callback, session, guard
lib/supabase/           browser, server, proxy and service-role (admin) clients
lib/profile/            handle rules, Zod schemas, Server Actions, avatar upload
lib/video/              provider interface, Mux, uploads, link imports, webhooks, player
lib/data/               edits, drafts and publishing, markers, demo data
lib/search/             searchEdits(): Postgres and in-memory backends, colour maths, URL params
lib/limits.ts           upload and marker limits (mirrored in the database)
supabase/migrations/    SQL migrations
tests/                  unit/, db/ (PGlite), app/ (jsdom), visual/ (Playwright)
prototype/              the original Claude Design export
```

The ported screens are still the prototype's single logic class (plain JS, in
`components/uv/legacy/`). They move to typed components screen by screen as each one
gets real data.
