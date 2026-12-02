# Instant Link Collector v1

Save any web page to your own cloud database with a single click, from a Tampermonkey
userscript. All metadata extraction (URL, title, `og:image`) happens in the browser, so the
server never scrapes anything and can run entirely on free tiers.

- **Ingestion:** `POST /api/links` — secret-key protected, no scraping, no Puppeteer.
- **Dashboard:** `/` — password-protected grid of link cards (thumbnail, title, open button).
  Sign-in is a dedicated page (`/login`) with a single password field, no username.
- **Link management:** star a link as a favorite, edit its title/URL/thumbnail, delete it, or
  add one by hand — from the dashboard.
- **Albums:** a second tab on both dashboards (`?tab=albums`) where links can be grouped into
  named collections. A link can sit in several albums, and the link itself never moves. Each
  album belongs to one page — `/` or `/locked` — and is only ever listed there.
- **Bulk filing:** tick several cards at once and file them all into one album in a single
  action — including into an album created on the spot.
- **Locked area:** `/locked` — a dark, passcode-protected page where domains can be marked as
  hidden. Their links disappear from `/` entirely and live only there.
- **Read API:** `GET /api/links` — secret-key protected JSON.
- **Agent API:** `/api/agent/*` + a small skill/CLI in [`agent-skill/`](agent-skill/link-collector) so
  an AI agent (Hermes) can search, add, edit, summarise, file and — after a confirmation step —
  delete links. See [Agent API](#agent-api).
- **Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Drizzle ORM · Turso/libSQL.

Planning and design documents live in [`docs/instant-link-collector/`](docs/instant-link-collector),
the login page / navbar work in [`docs/dashboard-login-navbar/`](docs/dashboard-login-navbar),
the filter work in [`docs/dashboard-filters/`](docs/dashboard-filters), the locked area /
link management in [`docs/locked-domains-and-link-management/`](docs/locked-domains-and-link-management),
albums in [`docs/albums/`](docs/albums), bulk album filing in
[`docs/bulk-album-assign/`](docs/bulk-album-assign), per-page albums in
[`docs/album-scope/`](docs/album-scope), the card's cover/membership affordances in
[`docs/link-card-affordances/`](docs/link-card-affordances), the album-membership filter in
[`docs/album-membership-filter/`](docs/album-membership-filter), and the list view plus
multi-category filter modal in [`docs/link-list-and-multi-filter/`](docs/link-list-and-multi-filter),
and the agent bridge in [`docs/agent-bridge/`](docs/agent-bridge).

---

## 1. Requirements

- Node.js 20.12 or newer (this project is developed on Node 24).
- A Turso database for production (optional for local development).
- Tampermonkey installed in your browser.

> **Windows PowerShell note:** if `npm` is blocked by the execution policy
> (`npm.ps1 cannot be loaded`), use `npm.cmd` instead of `npm` for every command in this
> README.

> **Windows port note:** Hyper-V reserves blocks of local ports, which can make a default
> port fail with `EACCES`. This project defaults to port **4200** (set in `package.json`),
> which avoids those reserved ranges. If you need a different port, check
> `netsh interface ipv4 show excludedportrange protocol=tcp` and override with:
>
> ```powershell
> npm.cmd run dev -- -p 4300
> ```
>
> Then set `CONFIG.API_BASE_URL` in the userscript to the same origin
> (`http://localhost:4200` by default).

---

## 2. Setup

```bash
npm install
```

Create the local environment file and fill in the secrets:

```bash
cp .env.example .env.local
```

Generate values (PowerShell-friendly):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

1. Put the first value in `SECRET_KEY` — shared with the userscript.
2. Put a second, different value in `DASHBOARD_PASSWORD` — the dashboard login password.
3. Put a third value in `LOCKED_PASSCODE` — the passcode for the hidden area at `/locked`.
   It can be any string you can retype, for example a passphrase.

`DASHBOARD_PASSWORD` and `LOCKED_PASSCODE` have no minimum length: any non-blank value works.
A long random one is still the safest choice, especially over the public internet.

Create the database schema:

```bash
npm.cmd run db:push
```

`db:push` creates the current schema in one step, which is all a fresh database needs. If you
already had a database from before the `domain` column was added, apply the migration instead,
because only a migration can also backfill the domains of the links you already saved:

```bash
npm.cmd run db:migrate
```

A database created with `db:push` has no migration history, so `db:migrate` would try to
recreate the tables it already has. For that case run the statements in
`drizzle/0001_*.sql` against it directly — they add the column, index it, and backfill every
existing row. A database created before favorites and locked domains existed needs the same
treatment for `drizzle/0002_*.sql`, which adds `links.is_favorite` and the `locked_domains`
table. Likewise `drizzle/0004_*.sql` gives albums their `scope` column: beyond the DDL it carries
a backfill `UPDATE` that moves an album whose members are all hidden onto the locked side, so a
`db:push` alone (which only syncs the shape) must be followed by that `UPDATE`.

Start the app:

```bash
npm.cmd run dev
```

Open `http://localhost:4200`. You are redirected to the login page at `/login`, which asks
for a single password — enter the value of `DASHBOARD_PASSWORD`. There is no username
field and no browser popup. The session is kept in a signed, `HttpOnly` cookie for 7 days.

Want something to look at first? Seed a demo dataset:

```bash
npm.cmd run db:seed
```

It adds 23 dummy links across ten domains, six albums (one per side, plus an intentionally
empty `Later`), memberships that cover zero, one, and two albums, and two locked domains so
`/locked` has content. Rows carry fixed `seed-…` ids and URLs, so the command is
idempotent — run it twice and nothing is added twice.

```bash
npm.cmd run db:seed:reset      # remove only the seeded rows
npm.cmd run db:seed -- --dry-run
npm.cmd run db:seed -- --db=file:./scratch.db
```

### Environment variables

| Name | Required | Notes |
| --- | --- | --- |
| `TURSO_DATABASE_URL` | yes | `file:./local.db` locally, `libsql://<db>-<org>.turso.io` in production. |
| `TURSO_AUTH_TOKEN` | production | Required for Turso, empty for local files. |
| `SECRET_KEY` | yes | 32+ random characters. Used by the API and the userscript. |
| `DASHBOARD_PASSWORD` | yes | Any non-blank value. If unset or blank, the dashboard returns `503`. |
| `AGENT_API_KEY` | for the agent | Key for `/api/agent/*` (`x-agent-key`). If unset or blank, only those routes return `503`. Separate from `SECRET_KEY`. |
| `LOCKED_PASSCODE` | for `/locked` | Any non-blank value. If unset or blank, only `/locked` returns `503`; the rest of the dashboard keeps working. |

`.env.local` is gitignored. Never commit real values.

---

## 3. Setting up Turso

The app stores links in a **Turso** (libSQL) database. Local development uses a plain file
(`file:./local.db`), so you only need this section when you want a hosted database — for
example before deploying. It takes about five minutes, and the free tier is enough.

### 3.1 Create the database

1. Go to <https://turso.tech> and sign up (GitHub sign-in works).
2. In the dashboard, click **Create Database**.
3. Give it a name (for example `link-collector`) and pick the region closest to you.
4. Open the new database and use **Connect** / **Copy URL** to reveal the credentials.

### 3.2 Note the two values

| Value | Looks like | Goes into |
| --- | --- | --- |
| Database URL | `libsql://link-collector-yourname.turso.io` | `TURSO_DATABASE_URL` |
| Auth token | a long `eyJhbGciOi...` JWT string | `TURSO_AUTH_TOKEN` |

> The auth token grants full access to the database. Treat it like a password: keep it in
> `.env.local` and in your host's environment settings, never in the repository.

### 3.3 Point the app at it

Edit `.env.local`:

```bash
TURSO_DATABASE_URL="libsql://link-collector-yourname.turso.io"
TURSO_AUTH_TOKEN="eyJhbGciOi..."
```

Create the tables in the hosted database, then restart the dev server:

```bash
npm.cmd run db:push
npm.cmd run dev
```

### 3.4 CLI alternative

If you prefer the terminal, the Turso CLI does the same thing:

```bash
# install: https://docs.turso.tech/cli/installation
turso auth login
turso db create link-collector
turso db show link-collector --url        # -> TURSO_DATABASE_URL
turso db tokens create link-collector     # -> TURSO_AUTH_TOKEN
```

### 3.5 Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `TURSO_DATABASE_URL is not set` | No `.env.local` (or the variable is blank). Copy `.env.example` and fill it in. |
| `The link database is not reachable` on the dashboard | The URL/token pair is wrong, or the tables do not exist yet. Re-check both values, then run `npm run db:push`. |
| Same panel, but the URL and token are definitely right | The connection works and the schema is simply older than the code — typically an earlier `db:push` was interrupted, so some objects are missing (the server log says `no such table: locked_domains`). Run `npm run db:push` again: it only adds what is missing and leaves existing rows alone. |
| `authentication error` / `401` from libSQL | `TURSO_AUTH_TOKEN` is wrong, expired, or belongs to a different database. Create a fresh token. |
| Works locally, `500` in production | The environment variables were not added in the host's dashboard. See §8. |

---

## 4. Installing the userscript

1. Open Tampermonkey → **Create a new script**.
2. Replace the template with the contents of
   [`userscript/link-collector.user.js`](userscript/link-collector.user.js).
3. Edit the `CONFIG` block at the top of the file:

   ```js
   API_BASE_URL: "http://localhost:4200",  // or your Vercel URL
   SECRET_KEY: "<the same value as the server's SECRET_KEY>",
   ```

4. Save (Ctrl+S). A bookmark button appears in the bottom-right corner of every page.

> **Keep the secret out of git.** The committed file ships with `SECRET_KEY: ""` on
> purpose. Filling it in is a local, uncommitted edit — check `git diff` before every
> commit so the key is never pushed.

### How the button behaves

| State | What you see |
| --- | --- |
| Idle | Bookmark icon, bottom-right |
| Clicked | Icon becomes a spinner, toast shows `Saving...` |
| Success | Green `Saved successfully!` for 2 seconds |
| Wrong key | Red `Unauthorized. Please update Secret Key.` for 3 seconds |
| Network / server error | Red `Error: Failed to save link` for 3 seconds |

Clicking again while a request is in flight does nothing, so double clicks cannot create
duplicate requests.

### Where the button is *not* injected

`CONFIG.BLACKLIST_HOSTS` and `CONFIG.BLACKLIST_URL_PATTERNS` block localhost, `.local` and
`.internal` hosts, PDF documents, and a list of banking and payment domains (an entry also
covers its subdomains). Extend these lists as needed — no other code has to change.

---

## 5. API reference

### `POST /api/links`

```bash
curl -X POST http://localhost:4200/api/links \
  -H "content-type: application/json" \
  -H "x-secret-key: $SECRET_KEY" \
  -d '{"url":"https://example.com/a","title":"Example","thumbnail":null}'
```

| Status | Error code | Meaning |
| --- | --- | --- |
| 200 | — | Saved. `data.inserted` is `true` for a new URL, `false` when an existing row was updated. |
| 400 | `INVALID_JSON` | Body is not valid JSON. |
| 400 | `VALIDATION_ERROR` | `url` or `title` missing/invalid, or a field too long. |
| 401 | `UNAUTHORIZED` | `x-secret-key` missing or wrong. |
| 500 | `INTERNAL_ERROR` | Database failure. Details are logged, never returned. |

Saving the same URL twice updates `title`/`thumbnail`/`updated_at` instead of creating a
second row (enforced by a unique index on `url`).

### `GET /api/links?limit=100`

Requires `x-secret-key`. Returns `{ ok: true, data: { links: [...] } }`, most recently
saved first. `limit` accepts 1–200 and defaults to 100.

### `GET /api/health`

Open, no auth. Returns `{ ok: true }` and nothing else.

### `POST /api/auth/login`

The dashboard login. Body: `{ "password": "..." }`. There is **no username field** — one
shared password is the entire credential.

| Status | Meaning |
| --- | --- |
| 200 | Password accepted. Sets the `lc_session` cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, 7 days, `Secure` in production. |
| 400 | `INVALID_JSON`, or `VALIDATION_ERROR` when `password` is missing/empty. No cookie is set. |
| 401 | `UNAUTHORIZED` — wrong password. No cookie is set. |
| 503 | `UNCONFIGURED` — `DASHBOARD_PASSWORD` is missing or blank. |

The cookie holds only an expiry and an HMAC signature (signed with the dashboard password);
the password itself is never stored in it. That also means changing `DASHBOARD_PASSWORD`
invalidates every existing session.

### `POST /api/auth/logout`

Clears the `lc_session` cookie (`Max-Age=0`) and returns `{ ok: true }`. Sessions are
stateless, so there is nothing else to clean up.

### Dashboard pages

Everything except `/login` and `/api/*` requires the `lc_session` cookie. Without it you are
redirected to `/login?next=<the page you asked for>`; `?next=` is sanitised, so it can only
ever point at a path on this site (no open redirect). While `DASHBOARD_PASSWORD` is unset or
blank, gated pages answer `503` instead of rendering.

### Filtering and search

The dashboard list can be narrowed by domain and album — each with **include** and
**exclude** lists — by favorites, and by free text. The filter state lives in the
URL, so a filtered view can be reloaded, bookmarked, and shared.

The filter bar has a **Filter** button that opens a two-pane modal: categories on
the left (Domain, Album), and a searchable Include/Exclude selector on the right.
Every option starts **checked on the Include side** — a fresh modal filters
nothing. Unchecking an option moves it to the Exclude side (unchecked); checking
it in Exclude moves it back to Include. Checked = include, unchecked = exclude, so
a value can never be on both sides at once. The Album category lists every album
on the current side by name (with its link count), plus a pinned **Not in an
album** option. The bar also switches between the card **Grid** and the detailed
table **List** view, whose rows open their link when clicked.

| Parameter | Meaning |
| --- | --- |
| `?domainExclude=` | Domain **exclude** — these are the values you uncheck; the rest are included. Repeat for several. The modal persists exclusions rather than the full include list, so a domain added later is included by default. |
| `?domain=` | Domain include — kept for saved links that spell out a whitelist (e.g. `?domain=a.com`). Lowercased before it is matched, so `?domain=Example.COM` works. |
| `?albumExclude=` | Album id **exclude** — the unchecked albums; every other album is included. Repeat for several. |
| `?album=` | Album id include — kept for saved whitelist links. Repeat for several. |
| `?albumNone=1` | Only links filed into no album on this side. It clears any album include/exclude values. |
| `?q=` | Case-insensitive substring of the **title** or the **url** (which also covers the domain), e.g. `/?q=hotel`. `%` and `_` are matched literally, not as wildcards. |
| `?favorite=1` | Only starred links. `1`, `true`, `on`, and `yes` all switch it on; anything else is off. |
| `?view=list` | The detailed table list instead of cards. Omit it for the grid. The view is a display choice, not a filter: clearing filters keeps it. |

Everything can be combined
(`/?domainExclude=b.com&albumExclude=<id>&q=hotel&favorite=1&view=list`) and all of
it is optional; an empty or whitespace-only value means "no filter". Over-long
values are truncated (200 characters for the search, 253 for the domain, 50
values per list) rather than ignored. A value that appears in both lists is kept
only in include.

Old links keep working: `?album=none` is read as `albumNone=1`, and `?album=in`
simply applies no album filter (the new UI has no "in any album" choice).

The album filters are **side-scoped**: `/` counts memberships in visible albums
only, and `/locked` counts the locked ones, so a hidden album's name, count, and
cover never reach the light page. A link that sits in several albums still appears
once. Album detail pages hide the Album category (every link there is already
inside that album) and ignore those parameters if a shared URL carries them.

Filtering and the 100-row cap are one query, so the limit applies to the **filtered**
result: narrowing the view never hides a match behind the cap. The modal's Domain
list is always built from every domain in scope, so an active filter cannot hide
the domain you want to switch to, and each option carries its link count. The count
line reads `4 links` unfiltered and `2 of 5 links` while filtering.


Domains are not parsed out of the URL on every read: `links.domain` is a real column,
derived once during validation and stored. A re-save rewrites it, so a link saved before the
column existed repairs itself the next time it is saved.

### Managing links

Every card has three controls: a star (favorite), a pencil (edit), and a trash can (delete).

- **Favorites** toggle in place. A starred card shows a badge over its thumbnail, and the
  `Favorites` button in the filter bar narrows the list to starred links. The `Grid`/`List`
  switch changes only the layout.
- **Edit** opens an inline form for the title, URL, and thumbnail. Changing the URL
  recomputes the domain, so a link can move between domains — including into or out of the
  hidden set. A URL that another link already uses is refused (`409`) and nothing changes.
- **Delete** asks for confirmation inside the card (no browser popup) and is permanent.
- **Add link** opens a compact form (URL required, title and thumbnail optional); an empty
  title is derived from the URL, e.g. `example.com/article`. Pasting a URL that is already
  saved updates that row instead of failing.

### Albums

`/` and `/locked` each have two tabs: **Links** (everything above) and **Albums**. An album is
a *named set of links*; nothing is copied, so favorites, editing, and deleting keep working on
the original link, and the same link can sit in several albums.

| Parameter | Meaning |
| --- | --- |
| `?tab=albums` | Opens the Albums tab. Anything else (including no parameter) is the Links tab. |
| `?aq=` | Album-name search, case-insensitive. The links tab keeps `q` / `domain` / `favorite`, and each tab ignores the other's parameters. |

- **The album list** shows that page's albums, ordered by name, with a 2×2 collage of the four
  most recently updated thumbnails in it, its name, and how many links it holds *on that page's
  side*. One thumbnail fills the whole tile; an album without thumbnails shows a grey tile
  named after its first domain, and an empty one shows a folder glyph. `New album` creates one,
  and the search box narrows the list.
- **Every album belongs to one page.** An album created on `/` is a light album; one created on
  `/locked` is a locked album. Each page lists, counts, and searches only its own, and the
  "add to album" panel on a card (and in the bulk bar) only offers that page's albums — so a
  locked album's name never appears on the light page at all. There is no move action: an album
  is created on the side it belongs to. Album names are unique *per side*, so `Anime` may exist
  once on each, and a duplicate on the same side is refused with `409`.
- **The album page** (`/albums/<id>`, or `/locked/albums/<id>` in the hidden area) shows the
  album's links in the usual grid or list, with the search, domain include/exclude, and
  favorites filters applied *inside* the album. Its count line reads `N of M links`.
- **Adding a link to albums** happens from the card: the folder button opens a small panel
  listing the page's albums as checkboxes (ticked = already in it). Checking adds, unchecking
  removes, and `+ New album…` creates one on this page and files the link into it in the same
  flow. No browser popups: the panel closes on `Done`, `Escape`, or a click outside.
- **Every card says which albums already hold it.** Under the title, a muted line reads
  `In Anime, Work, Ideas`; each name links to that album on the same page, so a light card
  links to `/albums/<id>` and a dark one to `/locked/albums/<id>`. Past three albums the rest
  collapse into `+N`, whose tooltip names them. The line only ever uses the page's own album
  list, so a locked album's name cannot appear on `/`.
- **Managing an album**: the pencil renames it (inline), the trash can asks for confirmation
  inside the card, and both are permanent in the same way link deletes are. Deleting an album
  deletes only the album — its links stay on the main list. On an album page, each card also
  offers `Remove from this album`, which never deletes the link itself.
- **Filing many links at once** happens on the **Links** tab. Every card has a checkbox, and the
  whole cover is that checkbox's label — clicking the thumbnail (or the domain placeholder when
  there is no image) ticks the card just like the box, and a second click unticks it. As
  soon as one is ticked an action bar appears at the bottom of the screen with the selection
  count, `Add to album`, and `Clear`. `Select all on this page` ticks every card the page is
  rendering (filters and the 100-row cap included), and when a filter hides part of the
  selection the bar says how many links are *out of view* — they are still filed. The panel that
  opens is the card popup's, in an add-only mode: clicking an album files the whole selection
  into it, links that were already there are reported as `already there`, and the selection
  stays selected afterwards, so the same set can go into a second album without re-ticking
  anything. No albums yet? `+ New album…` creates one and files the selection into it in the
  same flow. Adding is the *only* bulk action: there is no bulk delete, no bulk favorite, and
  the album pages keep their per-card `Remove from this album`. The selection itself is page
  state rather than a URL parameter — it is a transient action, and a page full of UUIDs would
  make a shared link unreadable — so a reload starts from nothing.
- **Albums obey the hidden/visible rule.** Counts and covers are computed with the same
  `locked_domains` condition the link queries use, so a hidden link cannot reach `/` through an
  album's count, cover, or placeholder domain. Filing is guarded too: a locked link can only join
  a locked album and a visible link only a visible one (`409` otherwise), and a membership whose
  link later changes side simply stops showing until the link comes back. Nothing is deleted, so
  unlock the domain and the link reappears in its album.
- Album names are unique ignoring case and surrounding whitespace *within a side* (`Anime` and
  `anime` cannot both exist on `/`), rename-to-the-same-name is a harmless no-op, and opening an
  album's detail URL on the wrong side answers `404` exactly like an unknown id.

### The locked area

`/locked` is a **dark** page behind a second secret. Click the icon-only lock button at the
right of the filter bar on `/`; without a passcode cookie you land on `/locked/unlock`, which
asks for `LOCKED_PASSCODE`.

- The page lists **only** links whose domain is locked, with the same filter bar (including
  the multi-category filter modal), favorites filter, grid/list view, card actions, and manual
  add form as `/`.
- The **Locked domains** panel lists every hidden domain with its link count, and can add or
  remove one. Locking applies to the domain, so links saved to it later are hidden too.
- Access lasts **one hour**; `Lock now` ends it immediately. The cookie (`lc_locked`) is
  `HttpOnly`, `SameSite=Lax`, and signed with the passcode under its own signature context,
  so a dashboard session can never be used as a passcode (even if both secrets are equal).
- A locked domain is invisible on `/`: its links are excluded from the list, the search, the
  dropdown, and the count. Removing it from the panel brings the links straight back.

Unlocking a hidden domain is decided by the passcode, so `LOCKED_PASSCODE` is required for the
whole page — but `/` and the ingestion API keep working if it is not set.

### Dashboard endpoints

These are called by the dashboard itself and are authenticated by the `lc_session` cookie (not
`x-secret-key`), so they are same-origin only and send no CORS headers.

| Endpoint | Body | Notes |
| --- | --- | --- |
| `POST /api/dashboard/links` | `{ url, title?, thumbnail? }` | Adds a link by hand. `title` falls back to `host + path`. |
| `PATCH /api/dashboard/links/:id` | any of `{ title, url, thumbnail, isFavorite }` | Edits a link. `409` when the URL belongs to another link, `404` when the link is gone. |
| `DELETE /api/dashboard/links/:id` | — | Permanent, and also removes the link from every album. `404` when there was nothing to delete. |
| `POST /api/dashboard/links/:id/albums` | `{ albumId }` | Puts the link in an album. Idempotent: `{ added: false }` when it was already there, `404` when the album or link is gone, `409` when the album is on the other side of the lock (nothing is written). |
| `DELETE /api/dashboard/links/:id/albums/:albumId` | — | Takes the link out of one album, leaving the link and its other albums alone. |
| `POST /api/dashboard/albums/:id/links` | `{ linkIds: [...] }` | Files a whole selection into one album, in one transaction. Answers `{ added, alreadyIn, skipped }`; ids that no longer exist — or that are on the other side of the lock — are skipped instead of being written. `400` for a missing/empty/over-long list (200 ids max), `404` when the album is gone. |
| `POST /api/dashboard/albums` | `{ name, scope }` | Creates an album on `"visible"` or `"locked"`. `201` with the album, `400` for a blank/over-long name or a missing/unknown `scope` (nothing is written), `409` for a name another album on that same side has. |
| `PATCH /api/dashboard/albums/:id` | `{ name }` | Renames. `404` when gone, `409` on a name clash inside the album's own side; renaming to its own name (in any case) succeeds. `scope` cannot be changed. |
| `DELETE /api/dashboard/albums/:id` | — | Deletes the album and its memberships. The links stay. |
| `POST /api/locked/unlock` | `{ passcode }` | Sets `lc_locked` for one hour. |
| `POST /api/locked/lock` | — | Clears `lc_locked`. |
| `POST /api/locked/domains` | `{ domain }` | Hides a domain. Accepts a pasted URL and normalises it. |
| `DELETE /api/locked/domains/:domain` | — | Reveals a domain again. |

The locked endpoints need the session **and** the passcode cookie; the link and album
endpoints need only the session. There is deliberately no `GET /api/dashboard/albums`: pages
and popups get their data as server-rendered props, and every mutation ends in a
`router.refresh()`. `/api/links` (the userscript API) is unchanged by all of this: it still
returns every link, hidden or not, because it is already behind `SECRET_KEY` and is a machine
interface rather than the screen you look at — and it neither reads nor writes albums.

### Agent API

`/api/agent/*` lets an AI agent manage links. It is authenticated by `x-agent-key`
(`AGENT_API_KEY`), sends **no CORS headers**, and is meant for server-to-server calls. The kit that
calls it lives in [`agent-skill/link-collector/`](agent-skill/link-collector): `SKILL.md` (the
agent's instructions) and `lc.py` (a standard-library Python CLI printing compact text).

| Endpoint | Notes |
| --- | --- |
| `GET /api/agent/links?q=&domain=&album=<id>&noAlbum=1&favorite=1&space=&limit=&offset=` | Compact rows `{id, title, domain, summary, albums[], fav}` plus `hasMore`. `q` matches title, URL and summary. Default `limit` 20, max 50. No URLs or thumbnails in the list. |
| `GET /api/agent/links/:id` | One link in full, with `url`, `thumbnail`, `space`. |
| `POST /api/agent/links` | `{url, title?, thumbnail?, summary?}`. Adds, or updates the link with that URL **changing only the fields sent**. `201` when new. |
| `PATCH /api/agent/links/:id` | Any of `title, url, thumbnail, summary, isFavorite`. `summary: ""` clears it. A URL change may not cross the public/private line (`409`). |
| `DELETE /api/agent/links/:id` | Without a valid `x-confirm` it deletes **nothing** and answers `409 CONFIRMATION_REQUIRED` with `{title, url, confirm}`. Repeat with `x-confirm: <token>` to delete. The token is valid 5 minutes and tied to that link as last updated, so an edit invalidates it. |
| `GET /api/agent/albums?space=` | `{id, name, count}` per album. |
| `POST /api/agent/albums` | `{name, space?}` (`public` by default). `409` for a duplicate name on that side. |
| `POST /api/agent/albums/:id/links` | `{linkIds: [...]}` (max 200). Answers `{added, alreadyIn, skipped}`. |

**Public vs private.** Everything is public unless the request says otherwise. The private space
(`/locked`'s links and albums) opens only for a request that carries `x-locked-passcode` with the
right `LOCKED_PASSCODE`, and only for that request: there is no cookie, session or token, so the
agent has to be given the passcode again every time. Id-based calls on a private link or album
without it answer `404`, exactly like an unknown id; a wrong passcode answers `403
PASSCODE_REQUIRED` after a one-second delay (`AGENT_FAILURE_DELAY_MS` overrides it). Neither secret is logged.
The passcode does appear in the chat you type it into, so it is only as private as that chat.

**Summary.** `links.summary` is an optional note (**max 20 words**, with a 500-character safety cap) shown under the title on
cards and list rows, editable in the add/edit forms, and searched by `q`. The userscript,
the share target and `/api/links` never send or return it, and a re-save by them keeps the stored one.

**Deploying it: migrate first.** The code now reads `links.summary` everywhere (including
`/api/links` and every dashboard page), so apply `drizzle/0005_*.sql` to Turso **before** the new
code goes live — `npm run db:migrate` with `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN` pointing at the
hosted database (or `db:push`). The migration only adds a nullable column, so the old deployment
keeps working against the migrated database; the reverse order (new code, old schema) answers `500`
to the userscript and the PWA. Then add `AGENT_API_KEY` in Vercel.

**Docs page.** The navbar's **Docs** entry (`/docs`, behind the dashboard login) walks through the
setup below, example prompts, the rules and troubleshooting, with this deployment's address filled in.
It never prints a secret.

**Installing the kit** on the Hermes host: copy `agent-skill/link-collector/` into Hermes' skills
folder, set `LC_BASE_URL` (your deployment URL) and `LC_AGENT_KEY` (= `AGENT_API_KEY`) in its
environment, and make sure `python3` is available. Try it: `python lc.py search --limit 3`.

**Using the MCP server instead (optional):** `agent-mcp/server.mjs` exposes the same 8 actions
(`search_links`, `show_link`, `add_link`, `edit_link`, `delete_link`, `list_albums`,
`create_album`, `file_links_to_album`) over stdio using `@modelcontextprotocol/sdk`. Copy and paste
this prompt into your MCP-capable agent to configure it:

```text
Configure the "link-collector" MCP server in your MCP config using stdio transport:

- command: node
- args: ["<ABSOLUTE_PATH_TO_REPO>/agent-mcp/server.mjs"]
- env:
  - LC_BASE_URL: http://localhost:4200
  - LC_AGENT_KEY: <the value of AGENT_API_KEY>

Once configured, verify it by calling "list_albums" or "search_links" (with limit: 3).
Remember: stay in the public space by default, never store my private-space passcode, and always ask for confirmation before passing a delete token.
```

> **Known gap, out of scope here:** `GET /api/links` (the userscript's read endpoint) still returns
> private links to anyone holding `SECRET_KEY`. It was left untouched so the installed userscript
> and PWA keep working; closing it is a separate task.

### CORS

The API answers the `OPTIONS` preflight and sends
`access-control-allow-origin: *` on **every** response, including `401`/`400`/`500`. This is
required because the userscript posts cross-origin from arbitrary sites, and the browser
hides the status code of an error response that lacks CORS headers. It is safe here: the
endpoint reads no cookies or ambient credentials, and every operation needs the secret key.

---

## 6. Testing

Tests are plain Vitest scripts and are meant to be run manually:

```bash
npm.cmd test          # one-off run
npm.cmd test:watch    # watch mode
```

Each run uses an isolated **in-memory** libSQL database with the real generated migration
applied, so no cloud credentials and no cleanup are required.

| Test file | Covers |
| --- | --- |
| `tests/validation.test.ts` | Payload parsing, normalisation, length caps, limit parameter, derived domain |
| `tests/link-management-validation.test.ts` | Manual-add payloads (derived title), link patches (≥1 field, no client domain), locked-domain normalisation, passcode payloads |
| `tests/login-input.test.ts` | Login payload validation (single password, no username) |
| `tests/auth.test.ts` | Secret-key verification, constant-time comparison, fail-closed behaviour |
| `tests/signed-token.test.ts` | The shared HMAC token: signing/verification, expiry, tampering, fail-closed |
| `tests/session.test.ts` | The dashboard token: 7-day expiry, and the cookies the login route sets |
| `tests/locked-session.test.ts` | The passcode token: 1-hour expiry, and that neither token can be replayed in the other's context |
| `tests/dashboard-auth.test.ts` | Gate decisions and the password check |
| `tests/locked-auth.test.ts` | The passcode check (blank ⇒ unconfigured) and the locked gate decisions |
| `tests/auth-routes.test.ts` | Login/logout handlers, cookie attributes, status codes, no cookie on failure |
| `tests/link-management-routes.test.ts` | Manual add / edit / delete handlers: session gating, derived domain, `404`/`409`, locked links still editable, and that deleting a link takes it out of its albums |
| `tests/locked-routes.test.ts` | Unlock / lock / lock-domain handlers: both cookies required, cookie attributes, idempotency |
| `tests/proxy.test.ts` | Redirect vs. allow vs. `503`, `?next=` handling, matcher exclusions |
| `tests/redirect.test.ts` | `?next=` sanitising (open-redirect protection), including the blocked prefixes |
| `tests/logger.test.ts` | Event shape, domain/IP extraction, serialization safety |
| `tests/link-filters.test.ts` | The filter URL contract: repeated domain/album include and exclude values, mutual exclusion, `?albumNone=`, legacy `?album=in`/`none`, `?view=list`, caps, URL building (including parameter order), clearing while keeping the view, count formatting |
| `tests/filter-selection.test.ts` | The modal's pure include/exclude rules: toggling, moving between columns, select-all, exclusive special options, completeness, and counting |
| `tests/multi-category-filter-modal.test.ts` | Modal markup: labelled dialog, category navigation, split Include/Exclude view, search placeholder, special option state, and footer actions |
| `tests/seed-dummy.test.ts` | The demo dataset's invariants: unique ids/urls, memberships point at real albums, locked links stay on the locked side, and the fixture still covers loose links, multi-album links, an empty album, and favorites |
| `tests/links-repository.test.ts` | Insert vs update, upsert idempotency, concurrent saves, ordering, scope (visible vs. locked), domain include/exclude, album include/exclude (side-aware, no duplicate rows), favorite filter, album-membership filter (in/none, both sides), search (incl. escaped `%`/`_`), domain list, counts |
| `tests/album-validation.test.ts` | Album name/membership payloads: trimming, blank rejection, the 100-character cap, the derived `nameKey`, the required `visible`/`locked` scope, and bulk `linkIds` lists (trimming, dedupe, the 200-id cap) |
| `tests/albums-repository.test.ts` | Album create/rename/delete, per-side listing and counting, per-side option lists and membership maps, same name on both sides, cross-side rename, scoped counts + covers + placeholder domain, membership add/remove idempotency (including the `scope-mismatch` refusal and the dormant case), bulk add counts with no orphan rows, and that deleting a link clears its memberships |
| `tests/albums-lib.test.ts` | Cover-collage slots (`COLLAGE_SLOTS`), album count formatting, detail-page hrefs for both themes, the page → side mapping (`albumScopeForPage`, `isAlbumScope`), and the card's membership preview (limit, album order, deleted ids) |
| `tests/album-scope-migration.test.ts` | The `0004` data migration: builds the pre-scope schema, inserts legacy albums (hidden-only, mixed, empty, visible-only), applies the real SQL, and checks the side each album lands on, that no membership/link/locked-domain row is lost, and that the index became per-side |
| `tests/link-card-affordances.test.ts` | The card's two affordances, rendered with `react-dom/server`: the cover is the checkbox's label on a selection page and inert on an album page, the checkbox keeps its `Select <title>` name, and the `In …` line lists album order, links to the right side, and collapses to `+N` |
| `tests/link-selection.test.ts` | The bulk selection rules: toggle, union/dedupe, remove, visible-vs-out-of-view partition, the bar's label, and the post-add report |
| `tests/album-routes.test.ts` | The six album + membership handlers: session gating, `400`/`404`/`409`, required scope, cross-side membership refusal, idempotent membership, bulk add counts, and that `nameKey` never leaves the server |
| `tests/dashboard-api.test.ts` | The client fetch helper (payload on success, message/status on failure, a request that never left the browser) and the two defensive payload readers |
| `tests/sql-support.test.ts` | Shared SQL helpers: LIKE-pattern escaping and unique-violation detection through drizzle's error wrapper |
| `tests/locked-domains-repository.test.ts` | Locking, unlocking, idempotency, and that a locked domain hides its links |
| `tests/api-links.test.ts` | Full `POST`/`GET`/`OPTIONS` behaviour, status codes, CORS, analytics events |
| `tests/agent-auth.test.ts` | Agent key + per-request passcode gate (503/401/403, no secret in logs, failure delay) and the delete confirmation token (binding, expiry, key isolation) |
| `tests/agent-routes-read.test.ts` | Agent search/detail/albums: public-only by default, private gate, compact rows, validation of `limit`/`offset`/`space`, `404` for private ids |
| `tests/agent-routes-links.test.ts` | Agent add/edit: field-preserving re-add, locked-domain gate, the no-leak URL conflict order, no boundary crossing |
| `tests/agent-routes-delete.test.ts` | Two-step delete: preview deletes nothing; token bound to link/`updatedAt`/time; private needs passcode on both steps |
| `tests/hermes-guide.test.ts` | The Docs navbar entry, deployment-origin detection from request headers, and the Hermes guide's content (incl. that it never prints a secret) |
| `tests/agent-routes-albums.test.ts` | Agent album create and bulk filing, per side, with the private-album `404` before any write |
| `agent-skill/link-collector/test_lc.py` | The CLI (`python -m unittest discover -s agent-skill/link-collector -p test_lc.py`): request building, output format, local passcode check, exit codes |
| `tests/time.test.ts` | Relative-time formatting boundaries |
| `tests/userscript.test.ts` | Blacklist rules and metadata extraction, run in a Node `vm` harness |
| `tests/test-db-helper.test.ts` | Migration application (including the `before`/`from` filters a mid-history migration test needs) and the unique index on `url` |

---

## 7. Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm run start` | Production build and server |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |
| `npm run test` | Vitest, single run |
| `npm run test:watch` | Vitest in watch mode |
| `npm run db:generate` | Generate a new SQL migration from `src/db/schema.ts` |
| `npm run db:migrate` | Apply the migrations in `drizzle/` in order (data backfills included) |
| `npm run db:push` | Apply the schema to the database in `.env.local` |
| `npm run db:seed` | Insert the dummy dataset (idempotent; `--reset` removes it) |
| `npm run db:studio` | Drizzle Studio |

---

## 8. Deploying

Setting up the hosted database is covered in [§3](#3-setting-up-turso); this section is the
rest of the deployment.

1. Push this repository to GitHub.
2. In Vercel, **Add New → Project** and import the repository.
3. Under **Settings → Environment Variables**, add all five:
   `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `SECRET_KEY`, `DASHBOARD_PASSWORD`,
   and `LOCKED_PASSCODE` if you use `/locked`.
4. Apply the schema to the hosted database once, from your machine:
   `TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... npm run db:push` (or `db:migrate` if the
   database already exists and you want the data backfills too).
5. Deploy, open the deployment, and log in at `/login`.
6. Point `CONFIG.API_BASE_URL` in your local userscript copy at the deployment URL.

Always serve over HTTPS: the login sends the password over the wire, and the session cookie
is only marked `Secure` in production.

The app uses Node.js serverless functions. Next.js 16 deprecates the Edge Runtime, so no
`runtime` export is set, and the PRD's "Edge Runtime **or** Serverless function" requirement
is met by the serverless function.

---

## 9. Security notes

- **The dashboard password is a shared secret**, not user accounts. Anything it protects is
  only as strong as `DASHBOARD_PASSWORD`. There is no minimum length, so use a long random
  value anyway, and always serve over HTTPS (Vercel does).
- **The session cookie is stateless and signed**, not encrypted, and contains no password —
  only an expiry and an HMAC of it. Forging one requires the dashboard password, and
  changing `DASHBOARD_PASSWORD` logs every session out immediately.
- **Login attempts are logged** as structured JSON (`dashboard_login_succeeded`,
  `dashboard_login_failed` with a reason and the client IP), so repeated failures are visible
  in the host's logs. Passcode attempts use the same shape (`locked_unlock_succeeded`,
  `locked_unlock_failed`), so the two are distinguishable in the logs.
- **The locked area is a second secret**, not a second account. `LOCKED_PASSCODE` is checked
  the same way as the dashboard password, and its cookie is signed under a separate signature
  context — so even if both secrets are set to the same value, a dashboard session cannot be
  replayed as a passcode, and vice versa.
- **Hidden means hidden by query, not by the interface.** Locked domains are excluded inside
  the repository SQL, so a locked link cannot leak through the list, the search, the domain
  dropdown, the count, or — since albums — an album's count, cover collage, or placeholder
  domain; there is no code path that forgets to filter. Albums themselves are scoped too: the
  light page only reads `visible` albums, and a locked album's name or id never reaches it.
- **Link and album mutations need the dashboard session.** Editing, deleting, and adding links,
  filing a link (or a whole selection) into an album, and creating/renaming/deleting an album all
  go through session-gated endpoints; changing what is hidden needs the session *and* the
  passcode. Ids are UUIDs, so they cannot be guessed from outside. The bulk endpoint only ever
  *writes* memberships, and any id it does not find in `links` — or that is on the other side of
  the lock — is skipped instead of stored, so even a hand-made request cannot leave a row behind
  that no page could ever show.
- **Rotating `SECRET_KEY`** immediately invalidates the userscript; update `CONFIG.SECRET_KEY`
  after rotating. It is separate from the dashboard login, which keeps working.
- **No scraping.** The dependency tree contains no browser automation or HTML parsing
  library; the browser supplies all metadata.
- Server-side error details are logged in structured JSON (Vercel captures them) and never
  returned to clients.

---

## 10. Project layout

```
src/
  app/
    (app)/                  authenticated pages: navbar layout + dashboard
      layout.tsx            renders the navbar
      page.tsx              dashboard: Links + Albums tabs (password protected, force-dynamic)
      docs/page.tsx         Docs: using the app from Hermes Agent
      albums/[id]/page.tsx  album detail: that album's visible links + full filters
    login/
      page.tsx              login page: single password field, no username
      login-form.tsx        client form (POST /api/auth/login)
    locked/
      layout.tsx            dark shell for the hidden area (adds the `dark` class)
      page.tsx              hidden links + locked-domain panel (passcode required)
      albums/[id]/page.tsx  dark album detail: that album's hidden links + full filters
      unlock/
        page.tsx            passcode prompt (redirects straight through when unlocked)
        unlock-form.tsx     client form (POST /api/locked/unlock)
    api/
      auth/login/route.ts             creates the session cookie
      auth/logout/route.ts            clears the session cookie
      dashboard/links/route.ts        POST: add a link by hand (session auth)
      dashboard/links/[id]/route.ts   PATCH / DELETE: edit, favorite, delete
      dashboard/links/[id]/albums/route.ts              POST: put the link in an album
      dashboard/links/[id]/albums/[albumId]/route.ts    DELETE: take it out again
      dashboard/albums/route.ts       POST: create an album
      dashboard/albums/[id]/route.ts  PATCH / DELETE: rename, delete
      dashboard/albums/[id]/links/route.ts              POST: file a selection into an album
      agent/links/route.ts            GET search + POST add (agent key)
      agent/links/[id]/route.ts       GET detail + PATCH edit + DELETE (confirmed)
      agent/albums/route.ts           GET list + POST create
      agent/albums/[id]/links/route.ts  POST: file many links into an album
      health/route.ts                 liveness probe (no auth, no data)
      links/route.ts                  POST + GET + OPTIONS (userscript, secret key)
      locked/unlock/route.ts          POST: exchange the passcode for a 1-hour cookie
      locked/lock/route.ts            POST: clear the passcode cookie
      locked/domains/route.ts         POST: hide a domain
      locked/domains/[domain]/route.ts  DELETE: reveal a domain
    globals.css             Tailwind entry + the class-based `dark` variant
    layout.tsx              root layout
  components/
    AddLinkForm.tsx         manual "add link" form
    HermesGuide.tsx         the Docs page body: how to use the app from Hermes Agent
    SummaryWordCount.tsx    "3/20 words" counter under the summary box
    AddToAlbumMenu.tsx      per-card album popup (one link, create + file in one flow)
    AlbumActions.tsx        inline rename / two-step delete for an album
    AlbumCard.tsx           cover collage / name / scoped link count
    AlbumCover.tsx          the 2×2 collage, grey placeholder, folder glyph
    AlbumCreateForm.tsx     "New album" form on the Albums tab
    AlbumGrid.tsx           the album grid and its two empty states
    AlbumMembershipLabel.tsx  "In Anime, Work +2" under a card's title
    AlbumPickerPanel.tsx    the shared album panel (toggle one link / file a selection)
    AlbumSearch.tsx         album-name search, drives `?aq=`
    DashboardTabs.tsx       the Links / Albums tab strip (`?tab=`)
    EmptyState.tsx          onboarding copy when there are no links
    LinkActions.tsx         star / add to album / inline edit / two-step delete
    LinkCard.tsx            cover / title / album names / domain / open button
    LinkCover.tsx           thumbnail or domain placeholder, plus the selection checkbox
    LinkFilters.tsx         search + domain + album + favorites, drives the URL
    LinkGrid.tsx            the card grid, its "no matches" state, and multi-select wiring
    LockedDomainsPanel.tsx  list, add, and unlock hidden domains
    LockedHeader.tsx        locked page heading + "Lock now"
    LogoutButton.tsx        navbar log out control
    Navbar.tsx              top navigation
    NavLinks.tsx            active-aware nav links
    NoMatches.tsx           shown when links exist but none match the filters
    PasscodeNotConfigured.tsx  shown when LOCKED_PASSCODE is unset or blank
    SelectAllToggle.tsx     "select all on this page" above the grid
    SelectionBar.tsx        the floating bar: count, out of view, add to album, clear
    SelectionProvider.tsx   the bulk selection state shared by the grid
    SetupProblem.tsx        shown when the database is unreachable
  db/
    client.ts               lazy libSQL client + drizzle instance, cached per URL
    albums.ts               album CRUD + memberships + per-side, scoped counts/covers (album SQL)
    links.ts                upsertLink + listLinks/listDomains/countLinks/updateLink/deleteLink (the only link SQL)
    locked-domains.ts       listLockedDomains + lockDomain/unlockDomain
    schema.ts               links + locked_domains + albums + album_links tables
    sql-support.ts          shared LIKE escaping + unique-violation detection
  lib/
    albums.ts               collage slots, count formatting, album detail hrefs, page -> side mapping
    api-auth.ts             session/passcode guards shared by the dashboard endpoints
    api-response.ts         JSON response builders (ok / 4xx / 5xx)
    auth.ts                 x-secret-key verification (userscript API)
    dashboard-api.ts        client-side fetch helper for the dashboard endpoints
    dashboard-auth.ts       dashboard password check + gate decision
    request-origin.ts       the deployment's address from request headers (Docs page)
    agent-api.ts            agent search parsing, compact rows, private-aware link/album lookup
    agent-auth.ts           x-agent-key + per-request passcode gate, delete confirmation token
    link-filters.ts         ?q= / ?domain= / ?album= / ?favorite= / ?tab= / ?aq= normalisation + URL building
    link-selection.ts       bulk selection rules: toggle, union, partition, labels, report
    locked-auth.ts          passcode check + locked gate decision
    locked-session.ts       the `lc_locked` token (1 hour)
    logger.ts               structured JSON events
    nav.ts                  navbar items (add a module here)
    redirect.ts             ?next= sanitising (open-redirect protection)
    session.ts              the `lc_session` token (7 days)
    signed-token.ts         the HMAC token both cookies are built on
    time.ts                 relative time formatting
    validation.ts           payload + query validation
  proxy.ts                  session gate for the dashboard pages
  types/api.ts              wire format + error codes
drizzle/                    generated SQL migrations (applied by tests too)
tests/                      Vitest suites and helpers
agent-skill/link-collector/ SKILL.md + lc.py + tests: the Hermes agent kit
userscript/
  link-collector.user.js    the Tampermonkey script
```
