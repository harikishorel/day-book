# ReflectHQ

Multi-tenant daily diary and work journal. Next.js 15 (App Router, Server Actions), TiDB Cloud Serverless
via Drizzle, Auth.js v5 (Google + email/password), Gemini summaries through the Vercel AI SDK, HSL theming
and GSAP motion.

## Setup

```bash
npm install                     # adds nextjs-toploader and zustand; refreshes package-lock.json (use this, not npm ci, the first time)
cp .env.example .env.local      # fill in every value
npx auth secret                 # prints an AUTH_SECRET to paste into .env.local
npm run db:push                 # creates the tables in TiDB (or: db:generate, then db:migrate)
npm run typecheck
npm run dev
```

**Google OAuth.** In Google Cloud Console create an OAuth client (Web) and add these redirect URIs:

- `http://localhost:3000/api/auth/callback/google`
- `https://YOUR-DOMAIN/api/auth/callback/google`

Put the client id and secret in `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

**TiDB.** `DATABASE_URL` is a plain `mysql://user:pass@host:4000/db` URI with no query string (URL-encode special
characters in the password). TLS 1.2+ with certificate verification is enforced in `src/lib/db.ts`.

**Self-hosting** (not Vercel): also set `AUTH_TRUST_HOST=true` and `AUTH_URL`.

## Creating the first Super Admin

Super admin is only ever granted in the database. After signing in once with Google:

```sql
UPDATE users SET role = 'SUPER_ADMIN' WHERE email = 'you@example.com';
```

Then sign out and back in. The middleware reads the role from the session cookie, so the new role is picked
up on the next sign-in. The `/admin/super` page itself re-checks the database on every request.

## How access control works

| Area | Rule |
| --- | --- |
| `/dashboard`, `/journal`, `/insights`, `/settings`, `/admin` | Signed-in users only (middleware), otherwise redirect to `/` |
| `/admin/super/*` | Middleware checks the session role; the page and every admin server action re-check the role in the database |
| Personal entries | `user_id = me AND scope = 'PERSONAL'`. No role widens this, including Super Admin |
| Official entries | Scoped to `organization_id`. Org admins read across members; org members see their own |
| Editing and deleting | Author only |

All entry queries go through `visibility()` in `src/services/entryService.ts`. The AI service applies the same rules
(`src/services/aiService.ts`).

## Layout

```
src/
  auth.config.ts      edge-safe Auth.js config (used by middleware)
  auth.ts             full config: Google, Credentials, DB-backed callbacks
  middleware.ts       route protection
  db/schema.ts        Drizzle tables
  lib/db.ts           singleton mysql2 pool on globalThis
  services/           entryService (queries), aiService (Gemini + audit log)
  app/                routes, server actions
  components/         UI, theme provider, GSAP wrappers
```

## Calendar and client cache

`/dashboard` renders `AppleCalendarStudio` (Day, Week, Month and Year views). Date, view and module filter are local
state mirrored into the URL with `history.replaceState`, so changing them never waits on the server.

- The page seeds a Zustand store (`src/stores/calendar-store.ts`) with the selected month and the months either side.
  Entries are indexed by `YYYY-MM-DD`; per-day counts by scope and module drive the cyan (Personal) and amber (Official) dots.
- Moving outside the loaded window fetches only the missing months (`GET /api/calendar/entries`), or one year of
  aggregated counts for the Year view (`GET /api/calendar/activity`). Requests are de-duplicated.
- Both routes re-check the session, apply the same `visibility()` rules as everything else, and return 409 if the
  workspace cookie changed in another tab.
- Quick capture (Day and Week views) uses the `quickCreateEntry` server action, which returns the saved entry so it
  appears immediately.
- `loading.tsx` plus `<Link prefetch>` in the header and dashboard keep route changes instant; `nextjs-toploader`
  shows progress for anything that is not prefetched. There is deliberately no `template.tsx`.

## Installable app (PWA)

- `src/app/manifest.ts` serves `/manifest.webmanifest` (standalone, portrait, `start_url: /dashboard`).
- `src/app/layout.tsx` sets the viewport (`viewport-fit=cover`, scaling locked) and the Apple web-app tags.
  Under `viewport-fit=cover` the app draws edge to edge, so the header, tab bar and landing page add `env(safe-area-inset-*)` padding.
- `src/components/InstallPrompt.tsx` offers installation: the native dialog on Chromium/Android (it keeps the
  `beforeinstallprompt` event), Share > Add to Home Screen steps on iOS Safari. It waits for the cookie card to be
  answered, and stays hidden for 14 days after a dismissal. Install needs HTTPS (or `localhost`).
- `public/sw.js` is a deliberately empty service worker (no caching), so authenticated pages are never stored.

### Brand and icons

`public/favicon.svg` is the single source for the mark. `npm run icons` renders `public/icons/*` from it
(`icon-*` for "any", `maskable-*` for Android adaptive icons, `apple-touch-icon`, `favicon-32`). The in-app
`BrandLogo` component draws the same mark but takes its colours from the active theme.

### Responsive layout

- Below 768px the header slims down and navigation moves to a fixed bottom tab bar (`BottomNav` in `nav-links.tsx`).
  `data-bottom-nav` makes `--dock-offset` (globals.css) grow, which is what cookie/install cards and page padding clear.
- Buttons, inputs, selects and date pickers are 44px tall below 640px. Modals become bottom sheets there.
- The week view is a grid (1, 2, 4, then 7 columns) and never scrolls sideways.

## Form controls

There are no native `<select>`, `<input type="date">` or `<datalist>` controls left. Browsers draw those popups
themselves, so they cannot match the theme (on Windows the option list rendered white-on-white).

- `components/select.tsx`: the one dropdown (header workspace menu, calendar jump, forms, admin). Controlled or
  uncontrolled, posts through a hidden input when given a `name`, full keyboard support.
- `components/combobox.tsx`: free text with suggestions (module names).
- `components/date-picker.tsx`: day, month and year panes in the app palette; posts an ISO `YYYY-MM-DD`.
- `components/popover.tsx`: the portaled, auto-flipping panel they share, so a modal or table can never clip it.
- `dayChipStyles` / `pressable` in `components/ui.tsx` keep the day circles and hover/press feedback identical everywhere.
  Hover styles are attached to the single element they affect, and transitions list their properties instead of `transition-all`.

## Cookie consent

`CookieConsent` stores the choice in `localStorage` (`daybook-cookie-consent`). Essential storage (session, workspace)
is always on. "Reject All" additionally stops the theme from being remembered; "Essential Only" and "Accept All"
keep it. Analytics is a reserved flag: nothing is collected today.

## Notes

- `ai_query_logs.user_prompt` and `raw_response` are `TEXT` (64 KB) as specified. Longer values are cut with a
  `[truncated]` marker before insert. Switch those columns to `mediumtext` if you need full-fidelity audit trails.
- Summaries are rate limited per user (`AI_RATE_LIMIT_PER_HOUR`, default 30) using `ai_query_logs`.
- `APP_TIMEZONE` decides what "today" means on the server (default UTC).
- Token usage is read as `inputTokens/outputTokens` (AI SDK v5) or `promptTokens/completionTokens` (v4).
