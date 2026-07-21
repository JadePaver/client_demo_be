# Aspentech Solutions — API Server

The backend for the Aspentech Solutions client demo: an **Express + Prisma**
REST API backed by **MySQL**. It serves the public content used by the
marketing site (templates, features, proposal intake) and powers the
authenticated **client / staff / admin portals** — accounts, JWT auth, project
inquiries, staff replies, team assignments, project updates, and meeting
scheduling.

Built with **Express 4**, **Prisma 5**, **MySQL**, **Zod** validation,
**JWT** (jsonwebtoken) auth, and **bcryptjs** password hashing.

---

## Quick start

```bash
npm install                  # install dependencies
cp .env.example .env         # then fill in DATABASE_URL etc.
npx prisma db push           # create/sync tables from prisma/schema.prisma
node prisma/seed.js          # seed templates, features, and demo accounts
npm run dev                  # start the API at http://localhost:5000
                              # (uses `node --watch` — restarts on file change)
```

> **Windows note:** `node --watch` holds a file lock on the generated Prisma
> query engine. If you change `prisma/schema.prisma`, **stop the dev server
> first**, then run `npx prisma db push` (or `db:generate`), then restart.
> Running `db push`/`generate` while the watcher is alive fails with
> `EPERM: operation not permitted, rename ...query_engine-windows.dll.node`.

### Environment variables (`.env`)

| Variable | Example | Purpose |
|---|---|---|
| `DATABASE_URL` | `mysql://root:password@localhost:3306/client_demo` | MySQL connection string |
| `PORT` | `5000` | API port |
| `NODE_ENV` | `development` | `development` \| `production` — also affects morgan log format |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed frontend origin |
| `JWT_SECRET` | — | Signing secret for auth tokens (set this — see [middleware/auth.js](src/middleware/auth.js)) |

See [.env.example](.env.example) for the template.

### npm scripts

```bash
npm run dev          # node --watch src/server.js — auto-restarts on changes
npm start             # node src/server.js — no watcher (production-style)
npm run db:generate   # prisma generate — regenerate the Prisma Client
npm run db:push       # prisma db push — sync schema.prisma to the database, no migration file
npm run db:migrate    # prisma migrate dev --name init — create a tracked migration
npm run db:seed       # node prisma/seed.js — (re)seed templates, features, demo accounts
npm run db:studio     # prisma studio — browse/edit data in a local GUI
npm run db:reset      # prisma migrate reset --force — drop, recreate, reseed
```

---

## Demo accounts

Seeded by `prisma/seed.js` — one account per role, for exercising each portal:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@demo.com` | `Admin@2025` |
| Staff | `staff@demo.com` | `Staff@2025` |
| Client | `client@demo.com` | `Client@2025` |

---

## Architecture

```
src/
├── server.js              # entry point — starts the HTTP listener
├── app.js                 # Express app: security middleware, routers, error handler
├── lib/
│   └── prisma.js          # shared PrismaClient instance
├── middleware/
│   ├── auth.js             # requireAuth, requireRole(...roles), optionalAuth, JWT_SECRET
│   ├── validate.js         # Zod-schema request validator
│   └── errorHandler.js     # centralized error → JSON response mapping
└── routes/
    ├── templates.js         # GET  /api/templates            — public system templates
    ├── features.js          # GET  /api/features              — public feature/module library
    ├── contact.js            # POST /api/contact               — public proposal intake (rate-limited)
    │                          # GET  /api/contact[/:id]         — CRM listing (used by staff tooling)
    ├── auth.js                # POST /api/auth/register|login, GET /api/auth/me
    ├── client.js               # /api/client/*   — client portal (own inquiries, meeting requests)
    ├── staff.js                 # /api/staff/*    — staff portal (all inquiries, replies, status,
    │                              team assignments, project updates, meeting scheduling)
    └── admin.js                  # /api/admin/*    — user management (staff+admin only feature)

prisma/
├── schema.prisma            # data model (see below)
└── seed.js                  # seeds templates, features, and the 3 demo accounts
```

### Request pipeline ([app.js](src/app.js))

`helmet` → `cors` (locked to `CORS_ORIGIN`) → `morgan` logging → JSON body
parsing (1 MB limit) → rate limiting (120 req/min general API, 10 req/15 min
on `/api/contact` specifically) → routers → 404 fallback → centralized error
handler.

### Auth model ([middleware/auth.js](src/middleware/auth.js))

- Stateless JWT (`Authorization: Bearer <token>`, 24h expiry), signed with
  `JWT_SECRET`.
- Three roles: `client`, `staff`, `admin` (`User.role`, a plain string column
  — no enum migration needed to add a role).
- `requireAuth` — rejects unauthenticated requests.
- `requireRole(...roles)` — variadic; e.g. `requireRole('staff', 'admin')`
  lets admins reach staff-only routes without a separate code path.
- `optionalAuth` — attaches `req.user` if a valid token is present, but never
  rejects (used by `/api/contact` so both guests and logged-in clients can
  submit a request, with the inquiry auto-linked to the account when logged in).

### Data model ([prisma/schema.prisma](prisma/schema.prisma))

| Model | Purpose |
|---|---|
| `User` | Accounts — client / staff / admin |
| `Template` | Public system templates shown on the marketing site |
| `Feature` | Optional add-on modules (toggled in the Customizer / contact form) |
| `ContactInquiry` | A proposal request / project — status pipeline `new → reviewed → in_progress → converted/closed`, optional `projectTitle` + `estimatedDelivery` once staff formalize it |
| `InquiryResponse` | Threaded replies on an inquiry; `isInternal` hides staff notes from the client |
| `ProjectAssignment` | Which staff/admin users are on a project's team, with a role label (Lead, Developer, Designer, …) |
| `ProjectUpdate` | Progress posts from staff — `update` \| `milestone` \| `blocker`, each `isPublic` (client-visible) or internal-only |
| `MeetingRequest` | Client-submitted meeting requests with preferred time slots; staff schedules, declines, or completes them |

Run `npx prisma studio` for a quick visual browser of all of the above.

---

## API surface

All authenticated routes expect `Authorization: Bearer <jwt>`. Response
bodies are JSON; validation errors come from Zod via `middleware/validate.js`.

**Public**
- `GET /api/health` — liveness check
- `GET /api/templates`, `GET /api/features` — marketing content
- `POST /api/contact` — submit a proposal request (rate-limited, works logged out or in)
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`

**Client portal** (`requireRole('client')`)
- `GET /api/client/inquiries` — the caller's own requests
- `GET /api/client/inquiries/:id` — full detail: replies, team, public updates, meeting requests
- `POST /api/client/inquiries/:id/meetings` — request a meeting with preferred time slots

**Staff portal** (`requireRole('staff', 'admin')`)
- `GET /api/staff/stats`, `GET /api/staff/inquiries`, `GET /api/staff/inquiries/:id`
- `PATCH /api/staff/inquiries/:id/status` — move the pipeline stage
- `PATCH /api/staff/inquiries/:id/settings` — set `projectTitle` / `estimatedDelivery`
- `POST /api/staff/inquiries/:id/responses`, `DELETE /api/staff/responses/:id`
- `GET /api/staff/staff-users` — staff/admin roster for the assignment picker
- `POST /api/staff/inquiries/:id/assignments`, `DELETE /api/staff/inquiries/:id/assignments/:userId`
- `POST /api/staff/inquiries/:id/updates`, `DELETE /api/staff/project-updates/:id`
- `GET /api/staff/meetings`, `PATCH /api/staff/meetings/:id` — schedule / decline / complete

**Admin** (`requireRole('admin')`)
- `GET /api/admin/stats`, `GET /api/admin/users`
- `POST /api/admin/users`, `PATCH /api/admin/users/:id`, `PATCH /api/admin/users/:id/password`
- `DELETE /api/admin/users/:id` — blocked for self-deletion and for users with authored responses (409)

---

## Notes

- Passwords are hashed with `bcryptjs` (10 rounds); never stored or logged in plaintext.
- `ContactInquiry.userId` links a request to a client account only when
  `req.user.role === 'client'` at submission time — guests can still submit,
  and registering later automatically claims any prior requests filed under
  the same email (see `POST /api/auth/register`).
- The frontend (`../client_demo_material_app`) expects this API at
  `http://localhost:5000` in development; update `CORS_ORIGIN` and the
  frontend's fetch base if you change ports or deploy separately.
