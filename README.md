# Sports Venue Booking

Discover sports venues, check live slot availability, and book — with a full admin
dashboard to manage venues, slots and bookings. Monorepo with a React frontend and a
NestJS API backed by MySQL.

## Live demo

- **Web app:** https://sportvenuebooking.vercel.app
- **API health:** https://sports-venue-booking-application.onrender.com/api/health

| Role  | Email            | Password    |
| ----- | ---------------- | ----------- |
| Admin | `admin@svb.test` | `admin1234` |
| User  | `user@svb.test`  | `user1234`  |

> Hosted on free tiers, so the API may take **~30–60s to wake on the first request**
> (Render cold start) — after that it's instant.

## Features

- **Venue discovery** — searchable grid with **city** and **sport** filters and
  **pagination**; browse by sport or by city from the landing page.
- **Venue details** — pick a date and see **live slot availability** for that day.
- **Booking** — reserve an available slot. Bookings are **race-safe**: a slot can never
  be double-booked, even under concurrent requests (see below).
- **Availability** — a booked slot immediately becomes unavailable; cancelling frees it.
- **My Bookings** — view your bookings and **cancel** upcoming ones.
- **Auth & roles** — register / login with JWT; `USER` and `ADMIN` roles.
- **Admin dashboard** — create/edit/delete venues, manage slots per date, and view all
  bookings (sidebar + data tables).
- **Polished, responsive UI** — image-driven landing, navy/slate theme with serif
  display type, ₹ (INR) pricing, mobile nav, light textures.

### Race-safe booking

Booking runs in a transaction using a **conditional update** —
`UPDATE slot SET status='BOOKED' WHERE id=? AND status='AVAILABLE'`. The exclusive row
lock serialises concurrent requests, so exactly one booking wins and the rest get `409`.
There's an automated test, and a live check (`backend/`): 10 simultaneous bookings on one
slot → 1 success, 9 conflicts.

## Tech stack

| Area      | Choice                                              |
| --------- | --------------------------------------------------- |
| Frontend  | React + Vite + TypeScript, Tailwind CSS, shadcn/ui  |
| Backend   | NestJS + Prisma                                     |
| Database  | MySQL 8                                             |
| Auth      | JWT (Passport), bcrypt                              |
| Tooling   | npm workspaces, Docker Compose, Jest + Vitest       |

## Project structure

```
.
├── backend/            # NestJS API (Prisma, MySQL)
│   ├── src/            # auth, users, venues, slots, bookings, admin, health
│   └── prisma/         # schema, migrations, seed
├── frontend/           # React + Vite app (pages, components, lib)
├── docs/               # HLD + LLD design docs (diagrams, schema, API)
├── docker/             # MySQL init scripts
├── docker-compose.yml  # mysql + backend + frontend
└── .env.example        # copy to .env
```

## Prerequisites

- Node.js 20+ and npm 10+
- Docker + Docker Compose (for the DB, or to run the whole stack in containers)

## Quick start (local dev)

```bash
# 1. Install dependencies (all workspaces)
npm install

# 2. Create your local env file
cp .env.example .env

# 3. Start MySQL
npm run db:up

# 4. Apply the schema and seed demo data
npm run db:migrate
npm run db:seed

# 5. Run API + web together
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:4000/api (health: `/api/health`)

## Run everything with Docker

Builds and runs MySQL, the API, and the web app together:

```bash
docker compose up --build
```

Then seed demo data once (the API applies migrations automatically on start):

```bash
docker compose exec backend npm run prisma:seed:ci
```

- Web: http://localhost:5173
- API: http://localhost:4000/api

## Demo accounts

| Role  | Email            | Password    |
| ----- | ---------------- | ----------- |
| Admin | `admin@svb.test` | `admin1234` |
| User  | `user@svb.test`  | `user1234`  |

Registration always creates a regular `USER`; the admin is seeded.

## Scripts (run from the repo root)

| Command                | Description                      |
| ---------------------- | -------------------------------- |
| `npm run dev`          | Run API and web in parallel      |
| `npm run dev:backend`  | Run only the API                 |
| `npm run dev:frontend` | Run only the web app             |
| `npm run build`        | Build all workspaces             |
| `npm test`             | Run all tests                    |
| `npm run db:up`        | Start MySQL (Docker)             |
| `npm run db:down`      | Stop MySQL                       |
| `npm run db:migrate`   | Run Prisma migrations            |
| `npm run db:seed`      | Seed demo data                   |
| `npm run db:studio`    | Open Prisma Studio               |

## Testing

```bash
npm test -w backend    # 40 Jest unit tests
npm test -w frontend   # 23 Vitest + React Testing Library tests
npm test               # both
```

- **Backend (33):** auth, venues (filters + pagination), slots, the race-safe
  booking/cancel logic, and admin venue/slot operations.
- **Frontend (16):** price/time formatting, the debounce hook, the pagination
  component, the confirmation dialog, and the venue card.

## Environment variables

See [`.env.example`](./.env.example). Key values:

| Variable        | Purpose                                           |
| --------------- | ------------------------------------------------- |
| `DATABASE_URL`  | Prisma MySQL connection string                    |
| `API_PORT`      | API port (default 4000)                           |
| `CORS_ORIGIN`   | Allowed web origin(s)                             |
| `JWT_SECRET`    | JWT signing secret (use a long random value)      |
| `VITE_API_URL`  | API base URL the web app calls                    |
| `SEED_ADMIN_*`  | Seeded admin account                              |

## Deployment

- **Database:** managed MySQL (e.g. Railway / Aiven).
- **Backend → Render:** build `npm run build -w backend`, start
  `npm run prisma:deploy -w backend && node backend/dist/main.js`; set `DATABASE_URL`,
  `JWT_SECRET`, `CORS_ORIGIN` (your web origin).
- **Frontend → Vercel:** build `npm run build -w frontend`, output `frontend/dist`; set
  `VITE_API_URL` to the deployed API URL.

## Design & architecture docs

- [`docs/HLD.md`](./docs/HLD.md) — High-Level Design: scope (in/out), functional &
  non-functional requirements, assumptions, architecture + deployment diagrams, future scope.
- [`docs/LLD.md`](./docs/LLD.md) — Low-Level Design: ER diagram, full API spec,
  the race-safe booking algorithm, and sequence diagrams.
