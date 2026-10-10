# Daybook

Multi-tenant daily diary and work journal. Next.js 15 (App Router, Server Actions), TiDB Cloud Serverless
via Drizzle, Auth.js v5 (Google + email/password), Gemini summaries through the Vercel AI SDK, HSL theming
and GSAP motion.(Testing)

## Setup

```bash
npm install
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

## Notes

- `ai_query_logs.user_prompt` and `raw_response` are `TEXT` (64 KB) as specified. Longer values are cut with a
  `[truncated]` marker before insert. Switch those columns to `mediumtext` if you need full-fidelity audit trails.
- Summaries are rate limited per user (`AI_RATE_LIMIT_PER_HOUR`, default 30) using `ai_query_logs`.
- `APP_TIMEZONE` decides what "today" means on the server (default UTC).
- Token usage is read as `inputTokens/outputTokens` (AI SDK v5) or `promptTokens/completionTokens` (v4).
