# uvusta: architecture of the prototype, and the port plan

Status: phase 0 (read-only audit). No feature code has been written.
Companion doc: [SCHEMA.md](./SCHEMA.md).

---

## 1. What the repo actually is

```
index.html               page shell: imports boot.js and Main.dc.html?raw
src/dc/boot.js           puts npm React on window, injects the <x-dc> template, loads runtime.js
src/dc/runtime.js        generated "dc-runtime" (1,911 lines): compiles the template to React at runtime
src/pages/Main.dc.html   THE WHOLE APP: 283 KB, 1,399 lines
public/fonts/            Uvusta Sans 400/500/600 (woff2)
public/assets/           uvusta-owl.png (logo; inverted in light mode via CSS filter)
vite.config.js           only sets assetsDir: '_app'
```

The folder is **not a git repository** yet.

### 1.1 How it runs

1. `boot.js` parses `Main.dc.html`, adds the `<x-dc>` template and the `<script data-dc-script>` to `document.body`, then imports `runtime.js`.
2. `runtime.js` reads the template **in the browser** (`DOMParser`), compiles `{{ holes }}`, `<sc-if>` and `<sc-for>` into React elements, and evaluates the logic script with **`new Function(...)`**.
3. The result mounts at `#dc-root > div.sc-host`. Because `data-props` has a `$preview`, the runtime does *not* apply its full-page `height:100%` CSS, so the wrappers are plain divs.

This means:

- **The current runtime cannot render on a server.** It needs `DOMParser`, `window.React` and `eval`-style code loading. That rules out SSR in its current form, whatever framework hosts it.
- `new Function` blocks a strict Content-Security-Policy (`unsafe-eval` required).
- There's no TypeScript, no modules and no routing. Everything lives in one class.
- I checked whether the runtime adds styling the page depends on. The page uses **no** `style-hover`-style pseudo attributes and **no** atomic classes (`.fx`, `.col`…). The only runtime styling that reaches it is the two wrapper divs. Porting needs the page CSS plus those two wrappers.

### 1.2 Anatomy of `Main.dc.html`

| Lines | What |
|---|---|
| 10–60 | `<helmet>`: Google Fonts `<link>` (Inter Tight, Instrument Serif, DM Mono, Fraunces with `opsz/SOFT/WONK` axes) + one `<style>` of about 85 KB |
| 61–663 | Template: header, hero, browse, feed grid, detail, create, saved, galaxy, page-transition overlay, settings, toast, filter dialog, logo "drops", dock, intro, onboarding card |
| 665–791 | Mock data constants (`WHY`, `NOTES`, `ED`, `TAGS`, `BROWSE`, `ROLES`, `TOPICS`, …) |
| 792–1396 | `class Component extends DCLogic`: all state, handlers and view-model builders |

### 1.3 Styling and theme

- **Tokens** live on `html` (dark default) and `html.uv-light`:
  `--u-bg --u-sf --u-sf2 --u-sf3 --u-tx --u-tx2 --u-mu --u-ac --u-ink (RGB triplet) --u-head --u-chip`.
  `:root` derives the `--cr-*` (create / shared UI) and `--gx-*` (galaxy) tokens from them, so a theme switch is just one class on `<html>`.
- **Class prefixes, one per screen:** `uv-` global · `oi-` intro · `tp-` topic tiles · `dt-` edit page · `cr-` create · `sv-` saved · `gx-` galaxy · `st-` settings · `pt-` page transition · `sl-` filter nav.
- **The cascade is order-dependent.** The stylesheet has many later overrides and `!important` patches, for example `.oi-film`, `.oi-cone` and `.oi-glow` are each defined two or three times. **It must be moved verbatim, in order, as a single global stylesheet.** No CSS Modules, no Tailwind, no reordering.
- Most layout is **inline styles in the template** (about 60% of the markup). These become React `style` objects with identical values.
- Font weight trick: `-webkit-text-stroke:.24px currentColor; letter-spacing:.014em` on the app root and some overlays, reset on media, posters and SVGs.
- Breakpoints: 1100, 1080, 980, 900, 860, 820, 720, 640, 600px. Plus 20 `(hover:hover) and (pointer:fine)` blocks, 2 `(hover:none)` and 18 `prefers-reduced-motion` blocks. A global reduce rule kills every animation and transition.
- **Theme persistence:** `localStorage['uv-theme']` = `dark|light|system` (default dark). System mode listens to `matchMedia('(prefers-color-scheme: light)')`. The theme is applied in `componentDidMount`, so a light-mode user currently sees a dark first frame.
- `localStorage['uv-pt']` = `on|off` (page transitions).

### 1.4 Motion inventory (all must survive)

About 80 `@keyframes`. The important systems:

| System | Where | Mechanics |
|---|---|---|
| Intro hero | `.oi*` | Projector beam (`oiBeamSway`, cones), colour washes, film grain (SVG `feTurbulence`), dust motes (30 fixed `INTRO_DUST` particles), owl brow, cheeks and eyes rising then opening, pupil drops (`oiDrop1/2`). Click = `fast`. Wheel-down or swipe-up = white flash (`oi-flash`), then onboarding. "Get started" = `oi.out` curtain (`oiOut` with a clip-path polygon) |
| Onboarding card | `.uv-ocard` | `uvCardIn` spring-in, width animates 540 → 760px on the topics step, `uv-shake` on an empty name. Finish: `suck` (card shrinks and spins into a core) → `boom` (ring, 18 sparks) → app un-blurs |
| Page transition | `.pt` | Owl cover slides up (470 ms), owl strokes draw and fill, eyes blink, hold (560 ms), slides out (620 ms). Implemented by **overriding `setState`**: any change to `view` is deferred behind the cover, then the page scrolls to top |
| Segmented "slide" pills | `[data-slide]` | `slideSync()` runs after **every** update and on resize. It measures the active `[aria-checked/current/pressed=true]` child and writes `--sx/--sy/--sw/--sh/--sr` so a `::before` pill glides |
| Popovers | `.uv-pop` | `uvPop` and `uvPopOut` with staggered `.uv-pi` children. Close waits 200 ms for the out animation |
| Feed tiles | `.uv-tile` | `uvIn` stagger, hover runs `uvPush` (slow 1.1 zoom on the poster), streaks, ring and UI decorations. The overlay buttons fade in |
| Edit page | `.dt*` | Ambient glow = the poster background blurred 48px behind the player (`.dt-amb`). Controls slide in after the first play (`ctrlCls: pre→on`). Breakdown panel and "Why it works" accordions |
| Create | `.cr*` | Drop zone, marker pins pop in (`crPin`), new row flash (`crRow`), marker popover (`crPop`) |
| Saved | `.sv*` | Masonry entrance (`svIn` with `--d` delay), remove animation (`sv-out`, 200 ms), then the undo toast |
| Galaxy | `.gx*` | Imperative rAF loop drawing on DOM nodes: pooled nodes, gooey SVG filter blobs, inertia, fisheye hover, zoom easing, mode morph |
| Dock | `.uv-dock` | Hidden until the pointer enters the bottom 72px. Always shown on touch |

---

## 2. Screen-by-screen map

The app is one state machine. `state.stage` is `'onb' | 'app'`, `state.intro` controls the hero, and `state.view` is `'grid' | 'detail' | 'new' | 'saved' | 'galaxy'`. **There is no URL routing.** Everything is at `/` and every reload starts over at the intro.

### 2.1 Intro hero (`introOn`)
- **UI:** owl mark, kicker "Video edits, broken down", H1 "The edits behind *the world's best* videos.", tagline, "Four quick questions", **Get started**, **I'll explore on my own**.
- **Data:** `INTRO_DUST` (decorative only).
- **Real data needed:** none. It needs a *persisted* "seen intro / onboarded" flag so it doesn't show on every visit.

### 2.2 Onboarding card (`isOnb`). Note: it has **four** questions, not three
1. **Name**: required, max 40, shakes when empty. "Only used to personalise uvusta".
2. **Role**: one of `ROLES` (7): Video Editor, Motion Designer, Colorist, Director, Creative Director, Producer, Other.
3. **Studio**: optional, max 60, "It goes on your profile next to your role". The button reads **Skip** when empty.
4. **Topics**: pick **at least 3 of 12** `TOPICS`, each rendered as a styled word tile (`.tp-word.tp-{k}`).
   Then **hello** ("Nice to meet you, {name}") → **Take the 10-second tour** (3 slides from `TOUR`: Breakdowns, Boards, Portfolio, over a fan of posters) or **I'll explore on my own**. Then the suck/boom finish.
- The app renders **behind** the card, blurred (`appCls: 'blur'`).
- **Real data:** `profiles` (display_name, role, studio), `topic_picks`, `onboarded_at`. Initials in the header avatar come from the name (fallback "AM").
- **Gap:** the design has **no sign-in or sign-up UI anywhere**. See the questions.

### 2.3 Header (always, except galaxy)
- Logo (goes home) · search pill · "+ Create" · avatar with chevron (opens **Settings**, not a profile).
- **Search popover:** "Recent" (last 2 queries, in memory) + "Ideas for you" (6 static `IDEAS`, each with a poster from `ED`).
- **Colour popover:** Grid (120 generated `SWATCHES`) or Spectrum (HSL picker). Up to 3 extra palette colours. **Search** sets `facet = {k:'color', list}`. The search pill then shows a colour chip with ×.
- **Real data:** `searchEdits()` (text and colour), per-user recent searches (or keep them local), curated "ideas".

### 2.4 Home feed (`isGrid`)
- **Hero:** static copy and "Start exploring" (custom eased scroll to `#uv-browse`).
- **Browse tabs:** Categories / Format / Technique / Creative Sequences (`BROWSE`, 4 groups × 6 values). The tab panel shows the first 3 of each. An active facet turns the tab solid with ×.
- **Filter button** opens a dialog: a search input, 3 quick format icons (Vertical / Horizontal / YouTube), a left nav (Trending + the 4 groups), a row of "trending editors" (first 7 unique creators in `ED`), and card grids per facet value, each with 2 mini posters.
- **Grid:** 16 per "page", infinite scroll through an `IntersectionObserver` sentinel (600px margin), **max 3 pages**, then "✦ You've reached the edge of this sky." Tiles alternate landscape (L) and portrait (P) slots with `PATTERN = L P P P L P P P L`, filling L slots with 16:9 or 1:1 edits and P slots with 9:16 or 4:5.
- **Tile:** time tags ("New", "2d ago"… **faked from grid position**), duration badge, poster, hover overlay with **Save/Saved**, **Like** (heart), **More options** (… with no handler).
- **Empty:** "Nothing in this part of the sky yet…"
- **Loading:** skeletons. Currently a **fake** 800–1100 ms delay.
- **Real data:** paged feed (`published_at` keyset), facets, `is_saved` / `is_liked` per viewer, the duration, aspect and poster of each edit, trending editors, facet cards with sample thumbnails.

### 2.5 Edit page (`isDetail`)
- Back (returns to grid, saved or galaxy, depending on `from`).
- **Player:** ambient glow + poster + big play button. **Playback is simulated**: a `setInterval` advances `pos` 0–100% over `dur`. The control bar appears after the first play: play/pause, `now / dur`, seek line with **technique markers** (tick + tooltip), Breakdown button with count, mute (does nothing).
- **Breakdown panel** (over the stage): numbered steps `01…` with name, timestamp, per-step progress rail, note ("What happened") and a "Why it works" accordion (What happened / Why it works / Use it). Clicking a step or marker **seeks**.
- **Steps are synthesized:** `[...e.tech, 'Sound design'].slice(0,3)`, placed at **fixed 18% / 47% / 74%**. The text comes from `NOTES[label]` and `WHY[label]` (fallback `WHY._`).
- **Info card:** title, avatar (initials + gradient by index), display name **derived from the handle** (`@kaito.cuts` → "Kaito Cuts"), handle, **Follow/Following**, facts (Length, Techniques count), **Save to a board** (toggles save only, no board picker), **Like**, **Copy link** (copies `location.href`, which is always `/` today).
- **"Explore this technique further":** 6 related edits ranked by shared-technique count.
- **Real data:** the edit with its creator, markers joined to technique copy, viewer state (saved, liked, following), related edits, a **real HLS player** and a **share URL**.

### 2.6 Add an edit (`isNew`)
- **Drafts sidebar:** "New draft", a list with a video thumbnail, title and "Saved N min ago". In memory only, holding a `blob:` URL.
- **Header:** "Add an edit · Posting to {name}'s profile" · status ("Unsaved changes" / "Draft saved") · Save draft · **Publish** (disabled until there's media and a title).
- **Media:** drag-drop or pick (MP4 / MOV / WebM, ≤ 500 MB, validated client-side). Preview `<video>` with autoplay, loop and mute. `loadedmetadata` sets the duration, real ratio and an auto format (w/h > 1.2 → Wide, < .85 → Vertical, else Square). Replace and Remove.
- **"Or bring it in from a link"** (Vimeo / YouTube / Drive) is stubbed: "Link import needs the uvusta backend."
- **Transitions (markers):** click the timeline (or press **M** / Enter) → popover "Transition at m:ss" → name (≤ 60) → pin plus list row. Seek chips, inline rename, delete. Times are rounded to 0.1 s, and markers within 0.05 s replace each other.
- **Form:** Title (≤ 80, required), "What makes it work" (≤ 500), Format (Vertical / Wide / Square), Original link (optional).
- **Publish today:** pushes into `ED`, with techniques = unique marker names (first 3) and format tag from aspect, then goes home with a toast.
- **No UI** to pick categories, techniques or creative sequences. A fully styled **board picker** (`.cr-bpick` / `.cr-bpop`, `boardPick()`) exists in the CSS and logic but isn't in the template.
- **Real data:** a Mux direct upload (resumable, 500 MB), `video_assets` status, `drafts` rows, `publish` → `edits` + `markers` in one transaction.

### 2.7 Saved (`isSaved`)
- **Sidebar:** "Saved · N edits across M boards". Boards list with a 3-poster cover: **All saved**, each board, and **Not on a board** (only when some saves have no board). **New board** inline form (≤ 40, case-insensitive dedupe).
- **Main:** board title + count, sort **Recent / A to Z** (sliding pill), a masonry grid of saved items with a duration badge, a **board `<select>`** (one board per save, or "No board") and a **remove** button with a 4 s **Undo** toast.
- **The model is one save per edit with at most one board.** It isn't many-to-many.
- **Seeded state:** 8 saves with order numbers as timestamps, 4 boards ("Transitions to steal", "Colour references", "Type in motion", "Client moodboard").
- **Real data:** `boards`, `board_saves`.

### 2.8 Galaxy (`isGal`)
- Fullscreen. The header is hidden and replaced by the logo (back), an **All / Vertical / Wide** filter, a count, **Grid / Close up** modes, zoom ± and a help line.
- An imperative canvas over pooled DOM nodes, tiling an infinite plane with a deterministic hash pick of **all** edits. Hover tooltip, click opens the edit, keyboard support (arrows, ±, Enter = centre, Esc).
- Vertical = 9:16 and 4:5. Wide = 16:9. 1:1 shows only in All.
- A `globe` mode exists in the code but isn't offered.
- **Real data:** a compact list of id, title, duration, aspect and poster. It needs a cap (for example the latest 300).

### 2.9 Settings dialog (`setOpen`)
- **Appearance:** Dark / Light / System cards with mini previews and a note line.
- **Motion:** Page transitions switch, Welcome intro **Replay** (resets to stage `onb`).
- **Missing for a real product:** sign out, profile editing and account deletion.

### 2.10 Global bits
- **Dock** (Home, Add an edit, Your boards, Galaxy view) with an active state.
- **Toast:** `.cr-toast`, 2.6 s.
- **Logo "drops" easter egg:** `eggStart` / `eggStop` exist but **aren't bound** to anything (dead).

---

## 3. Mock data inventory

All of it is in `Main.dc.html`, lines 666–791 plus the initial `state` on line 815.

```ts
// ED: 16 edits (12 distinct creators). Index = identity everywhere (saved, boardOf, liked use indices).
type MockEdit = {
  t: string;               // title
  by: string;              // creator handle, e.g. '@kaito.cuts'
  av: boolean;             // unused flag ("has avatar")
  tech: string[];          // 2 technique labels (keys of NOTES/WHY)
  sw: string[];            // software, e.g. ['Premiere Pro','After Effects'] (not rendered)
  dur: string;             // 'm:ss'
  r: '16 / 9' | '4 / 5' | '9 / 16' | '1 / 1';
  bg: string;              // CSS background used AS the video/poster
  streak?: string; ring?: string; ui?: true; grid?: true;      // decorative overlays
  txt?: string; tf?: string; ts?: number; tw?: number; ti?: string; tl?: string; tc?: string; // poster typography
  marks?: { id: string; sec: number; name: string }[];        // only on user-published edits
  mine?: true;                                                // sorts user's edits first
};

// TAGS: parallel array to ED (same index): the facet assignments
type MockTags = { cat: string[]; fmt: string[]; tq: string[]; seq: string[] };

// Technique copy, keyed by the fine-grained technique label (30 labels + '_' default)
const NOTES: Record<string, string>;                    // "What happened" (per technique, not per edit)
const WHY:   Record<string, [what: string, why: string, use: string]>;

const BROWSE: [key: 'cat'|'fmt'|'tq'|'seq', label: string, question: string, values: string[]][]; // 4 × 6
const IDEAS:  [label: string, posterIndex: number][];   // 6 search ideas
const TOPICS: [label: string, posterIndex: number][];   // 12 onboarding topics
const ROLES:  string[];                                 // 7
const TOUR:   [tag: string, title: string, text: string][]; // 3
const SUGGEST: string[];                                // unused
const SWATCHES: string[];                               // 120 generated hexes
const INTRO_DUST: { key; x; s; d; dl; dx }[];           // 30 decorative particles

// Initial state seeds
recent:    ['speed ramp', 'match cut']
saved:     { [edIndex]: orderNumber }                   // 8 entries
boardOf:   { [edIndex]: boardName }                     // 6 entries
boardList: string[]                                     // 4 boards
cDrafts:   Draft[]                                      // empty; Draft = snapshot of the create form + blob URL
follow / liked: { [handle | edIndex]: true }            // created on interaction
```

**Two technique vocabularies.** The browse facet uses plural group labels ("Speed Ramping", "Match Cuts", "Masking", "Motion Tracking", "Transitions", "Motion Blur"). The breakdown and markers use 30 singular, specific labels ("Speed ramp", "Match cut", "Whip pan", "J-cut"…). `SCHEMA.md` unifies them into one `techniques` table with a parent hierarchy and aliases.

**Two "format" meanings.** On the edit it's the *aspect* (Vertical / Wide / Square from the create form). In browse it's the *platform* (Reels, TikTok, YouTube Shorts, YouTube Videos, Vertical Videos, Horizontal Videos).

### 3.1 Synthetic or faked behaviour to replace

| Fake | Replace with |
|---|---|
| `setTimeout` loading 800–1100 ms (feed, detail, load-more) | Real query states. Skeletons show while fetching |
| Feed pages = the same 16 items repeated (every other page reversed), capped at 3 | Keyset pagination, end of results = "edge of this sky" |
| Time tags "New", "2d ago" by grid position | `published_at` (relative). "New" = within 48 h |
| Breakdown steps at 18/47/74% from `tech` | `markers` (`t_ms`) joined to `techniques` |
| Display name derived from handle; avatar = initials + gradient by index | `profiles.display_name`, `avatar_path`, gradient fallback seeded from the id |
| Simulated playback (`setInterval`) | Mux HLS in a headless `<video>` element with the existing controls |
| Poster = CSS gradient + typography | Mux thumbnail (`image.mux.com/{playback_id}/thumbnail.webp`). Seeded demo edits keep their CSS poster (see §4.4) |
| Colour search on a hex parsed from the CSS gradient | `edit_colors` extracted from the thumbnail when the asset is ready |
| Copy link = `location.href` | `/e/{public_id}` |
| `ED.push` on publish | `publish_draft()` RPC |

### 3.2 Dead or unwired code (I won't port it unless you want it)
Logo easter egg (`eggStart` / `eggStop`), the create board picker (`boardPick`, styled but not rendered), `cTechs` / `cSw` / `cTq`, detail `crumb` / `prev` / `next` / `swList` / `swNote`, `heroFaces`, `saveArc` / `savedN`, `SUGGEST`, `openBrowse`, `bars`, the intro `introBg` / `introC1` / `introC2`, galaxy `globe` mode, the "More options" button and the mute button.

### 3.3 Components that need real data

| Component | Reads | Writes |
|---|---|---|
| Header avatar | profile (initials, avatar) | none |
| Search popover | recent searches, ideas | recent search |
| Colour popover | none | none (runs a search) |
| Browse tabs, Filter dialog | categories, formats, techniques (browsable), creative sequences, trending editors, facet sample thumbs | none |
| Feed grid and tiles | `searchEdits()` page, viewer `is_saved` / `is_liked` | save, unsave, like, unlike |
| Edit page | edit + creator + markers + technique copy, viewer state, related | follow, save, like |
| Create | drafts list, upload status | upload, draft CRUD, publish |
| Saved | boards with covers and counts, saves | board create, save move, unsave, undo |
| Galaxy | compact edit list | none |
| Onboarding | topics, roles | profile, topic picks, onboarded |
| Settings | prefs | theme, transitions (local, optionally synced) |

---

## 4. Porting to Next.js (incremental, visuals unchanged)

### 4.1 Recommendation: Next.js, App Router

Staying on Vite is **possible**. Link-preview crawlers only need `<meta og:*>` in the HTML, and a small Vercel function could inject them into the SPA shell for `/e/:id`. That's less work up front.

I still recommend Next.js:
- Share pages get real SSR (body content for SEO, plus `generateMetadata` and `opengraph-image`).
- Route handlers for Mux uploads and webhooks, the OAuth callback and server-side Supabase all live in one deploy.
- It's your target stack, and the port is needed **either way**. The `.dc.html` runtime can't SSR, needs `unsafe-eval`, has no types, and keeps the whole app in one 1,400-line class. Wiring a real backend into that file would be throwaway work.

### 4.2 Phases

**P0: freeze a visual baseline (before touching anything).**
`git init`, then Playwright screenshots of the *current* Vite build. They become the golden images:
- **States:** intro (t = 0 and t = 2 s), each onboarding step, hello, tour 1–3, feed (loading and ready), search popover, colour popover in both tabs, browse panel, filter dialog, detail before play, after play and with the breakdown open plus "why" expanded, create empty, with media and with an open marker popover, saved (all, a board and the empty state, plus undo), galaxy grid and close-up, settings.
- **Matrix:** × dark/light × widths 1440 / 820 / 390.
- Deterministic mode: `animations: 'disabled'`, a fixed clock, and a fixed test video file for create.

**P1: a Next shell plus a faithful TSX port using the same mock data. No backend.**
- `app/layout.tsx`:
  - `<html lang="en" suppressHydrationWarning>`.
  - A tiny **inline head script** that reads `uv-theme` and sets `html.uv-light` *before first paint*. This removes today's dark flash for light users; nothing else changes.
  - The same Google Fonts `<link>`.
  - `app/globals.css` = the `<helmet>` `<style>` **byte for byte, in order**.
  - The two wrapper divs `#dc-root > .sc-host` are kept so heights and selectors match.
- Convert the template mechanically: `{{ x }}` → `{x}`, `<sc-if>` → `&&`, `<sc-for>` → `.map` (keeping the same `key`s), inline style strings → style objects with identical values, `onClick="{{ fn }}"` → handlers. I'll script most of this conversion.
- Split the logic class into a `UIProvider` (overlay state: pt, settings, filter, toast, popovers, dock), hooks per screen, and pure view-model builders kept nearly verbatim. Those builders are where the exact strings, delays and pixel values live.
- The galaxy engine is ported almost verbatim into a `useEffect` (it's already imperative DOM code). The same goes for `slideSync` (a layout effect after each commit plus resize) and the create timeline rAF loop.
- **Gate:** the visual diff against P0 has to pass (threshold about 0.1% for anti-aliasing) before any backend work starts.

**P2: routes and URLs (still mock data).**

| Route | Screen | Rendering |
|---|---|---|
| `/` | feed; `?q=`, `?cat=` `?fmt=` `?tq=` `?seq=`, `?color=hex,hex` | server-rendered first page + client infinite scroll |
| `/e/[publicId]` (optional `-slug`) | edit page | **SSR + `generateMetadata` + `opengraph-image`** |
| `/new`, `/new?draft=id` | create | client, auth required |
| `/saved`, `/saved?board=id` | saved | client, auth required |
| `/galaxy?f=v\|w&mode=focus` | galaxy | client |
| `/auth/callback` | Supabase PKCE exchange | route handler |
| `/api/uploads`, `/api/webhooks/mux` | Mux | route handlers |

- Header, dock, settings, filter dialog, toast, the page-transition cover and onboarding live in the shared layout, so they persist across routes exactly as today.
- **Page transition:**
  - In-app navigation goes through one `navigate(href)` helper (and a `<UvLink>`). It plays `pt.in` (470 ms), calls `router.push`, waits for the new route to commit, scrolls to top, then runs hold (560 ms) and out (620 ms). The timings and the "transitions off / reduced motion" bypass stay the same.
  - Browser back/forward can't be delayed, so those play hold → out only. That's the only behavioural difference.
- Edit page "Back" uses `router.back()` when the previous entry is ours, otherwise `/`. This replaces `state.from`.
- **Onboarding gate:** an `uv-onb` cookie (plus `profiles.onboarded_at`) lets the server decide whether to render the intro, so there's no flash of the feed first. "Replay intro" clears it locally.

**P3 onward: backend, one feature at a time** (each its own PR, each re-running the visual suite against seeded data):
1. Supabase schema, RLS and seed (the seed ports `ED` / `TAGS` / `NOTES` / `WHY` / `BROWSE` / `TOPICS` / `ROLES`, so seeded screens still match the baseline).
2. Auth and onboarding.
3. Feed and `searchEdits()`.
4. Edit page and the player.
5. Likes, follows and saves.
6. Boards.
7. Create: Mux upload, drafts and publish.
8. Colour search.
9. Galaxy.
10. Reports and notifications (both need UI decisions first).

### 4.3 Data layer conventions
- `lib/supabase/{browser,server,admin}.ts` via `@supabase/ssr`. A `proxy.ts` (Next 16's name for middleware) refreshes the session cookie.
- **Reads:** server components prefetch with TanStack Query (`dehydrate` / `HydrationBoundary`), and client components use the same query keys. Simple mutations (like, save, follow, boards, drafts) go **direct to Supabase under RLS** with optimistic updates. That matches today's instant toggles.
- **Server-only work** goes through route handlers or server actions: Mux upload URLs, webhooks, `publish_draft`, reports.
- **Zod** schemas in `lib/schemas/*` are shared by forms, route handlers and RPC inputs. The limits mirror the UI: title 80, description 500, marker 60, board 40, name 40, studio 60.
- `lib/video/provider.ts` is the interface. `lib/video/mux.ts` is the only file that imports `@mux/mux-node`:
  ```ts
  interface VideoProvider {
    createDirectUpload(opts: { ownerId: string; corsOrigin: string }): Promise<{ uploadId: string; url: string }>;
    getAsset(assetId: string): Promise<VideoAssetInfo>;           // status, duration, width, height, playbackId
    deleteAsset(assetId: string): Promise<void>;
    playbackUrl(playbackId: string): string;                      // HLS .m3u8
    thumbnailUrl(playbackId: string, o?: { timeSec?: number; width?: number; format?: 'webp'|'jpg' }): string;
    verifyAndParseWebhook(rawBody: string, headers: Headers): VideoEvent; // normalized: upload.created | asset.ready | asset.errored | asset.deleted
  }
  ```
- Uploads use `@mux/upchunk` (chunked, resumable, good for 500 MB) to a Mux direct-upload URL. A progress state needs a visual, and none is designed yet (see the questions).
- **Player:** `@mux/mux-video` (headless `<video>` with HLS) inside the existing `.dt-vid` frame and `.dt-ctrl` controls. **Not** Mux Player, whose own UI would change the look. The glow stays the blurred poster image, as today.
- `lib/search/searchEdits.ts` wraps the `search_edits` RPC (see SCHEMA.md §5).

### 4.4 Risks to pixel parity, and how I'll handle them
- **Real thumbnails aren't gradients.** Frames, radii, shadows and motion stay identical, but content changes. Seeded demo edits keep a `demo_poster` (the original CSS spec) so the visual suite compares like for like. Real uploads use thumbnails inside the same frames.
- **Hydration mismatch:** nothing reads `localStorage` or `window` during render. Theme is set by the head script, onboarding by the cookie.
- **CSS order:** one global file, imported once, never split.
- **Fonts:** keep the Google `<link>` in P1. Self-hosting later uses the same family names via `@font-face` (no `next/font`, which renames families).
- **Removing fake delays** makes skeletons flash briefly on fast networks. I'll keep the skeleton markup and only show it after 150 ms.

### 4.5 Proposed layout
```
app/(app)/layout.tsx        shell: header, dock, overlays, onboarding, pt cover
app/(app)/page.tsx          feed
app/(app)/e/[id]/page.tsx   edit (SSR) + opengraph-image.tsx
app/(app)/new/page.tsx  app/(app)/saved/page.tsx  app/(app)/galaxy/page.tsx
app/auth/callback/route.ts  app/api/uploads/route.ts  app/api/webhooks/mux/route.ts
components/{shell,onboarding,feed,edit,create,saved,galaxy,settings}/…
lib/{supabase,video,search,schemas,query}/…
styles/globals.css          (verbatim prototype CSS)
supabase/{config.toml,migrations/*.sql,seed.sql}
tests/visual/*.spec.ts
```

---

## 5. What you need to set up manually

1. **Git and GitHub:** this folder isn't a repo. Create one, since Vercel deploys from it.
2. **Supabase project** (pick a region near your users):
   - Note the Project URL, the **publishable (anon) key**, the **secret (service-role) key** and the DB password.
   - Install the Supabase CLI and Docker (for `supabase start` locally), then run `supabase login` and `supabase link --project-ref …`.
   - **Auth → URL config:**
     - Site URL = the production domain.
     - Redirect URLs = `http://localhost:3000/auth/callback`, `https://<prod-domain>/auth/callback` and `https://*-<team>.vercel.app/auth/callback` (previews).
   - **Custom SMTP** (Resend, Postmark…): the built-in sender is heavily rate-limited and unfit for real email sign-in.
3. **Google OAuth:**
   - In Google Cloud, set up the OAuth consent screen (app name, logo, domain, privacy policy URL).
   - Create an OAuth Client ID of type Web. Authorized redirect URI = `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Paste the client ID and secret into Supabase → Auth → Providers → Google.
4. **Apple sign-in:**
   - It needs a paid Apple Developer Program membership.
   - Create an App ID with Sign in with Apple, then a **Services ID** (web). Add your domain and the return URL `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Create a **Sign in with Apple key (.p8)**. Generate the client-secret JWT and paste the Services ID and secret into Supabase.
   - **The secret expires every 6 months.** Put a calendar reminder in.
   - If you'll email users, register your sending domain for Apple's private email relay.
5. **Mux:**
   - Create a separate Mux **environment** for development and for production.
   - In each, create an **Access Token** with Mux Video read + write.
   - Add a **webhook** pointing at `https://<domain>/api/webhooks/mux` and copy its signing secret.
   - For local webhooks, use a tunnel (ngrok or cloudflared) to your dev server.
6. **Vercel:** import the repo, set the env vars below for Development, Preview and Production, and add your domain.
7. **Domain** for production (needed for the OAuth consent screen, Apple, and the Supabase Site URL).

### Environment variables

| Name | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | all | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | all | the publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | the secret key. Used by the webhook and admin tasks. Never shipped to the client |
| `NEXT_PUBLIC_SITE_URL` | all | canonical origin for share links and OG |
| `VIDEO_PROVIDER` | server | `mux` (switch point for Cloudflare Stream later) |
| `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET` | server | per Mux environment |
| `MUX_WEBHOOK_SECRET` | server | per webhook endpoint |
| `SUPABASE_AUTH_GOOGLE_CLIENT_ID` / `_SECRET`, `SUPABASE_AUTH_APPLE_CLIENT_ID` / `_SECRET` | local only | referenced from `supabase/config.toml` via `env()` for `supabase start`. In the cloud they live in the Supabase dashboard |

Storage buckets (avatars), extensions and RLS are all created by migrations. Nothing to click.
