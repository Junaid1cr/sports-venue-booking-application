# Sports Venue Booking

Discover sports venues, check slot availability, and make bookings. Monorepo with a
React frontend and a NestJS API backed by MySQL.

> **Status:** Phase 1 — scaffold (monorepo, Docker MySQL, Prisma schema + seed, health
> check, API/web wired together). Auth, discovery, booking, and admin follow in later phases.

## Tech stack

| Area      | Choice                                             |
| --------- | -------------------------------------------------- |
| Frontend  | React + Vite + TypeScript, Tailwind CSS, shadcn/ui |
| Backend   | NestJS + Prisma                                    |
| Database  | MySQL 8                                            |
| Tooling   | npm workspaces, Docker Compose, Jest / Vitest      |

## Project structure

```
.
├── backend/            # NestJS API (Prisma, MySQL)
├── frontend/           # React + Vite app
├── docker/             # MySQL init scripts
├── docker-compose.yml  # Local MySQL
└── .env.example        # Copy to .env
```

## Prerequisites

- Node.js 20+
- npm 10+ (ships with Node)
- Docker + Docker Compose (for local MySQL)

## Getting started

```bash
# 1. Install dependencies (installs all workspaces)
npm install

# 2. Create your local env file
cp .env.example .env

# 3. Start MySQL
npm run db:up

# 4. Apply the schema and seed demo venues/slots
npm run db:migrate
npm run db:seed

# 5. Run API + web together
npm run dev
```

- API: http://localhost:4000/api (health: `/api/health`)
- Web: http://localhost:5173

## Useful scripts (run from the repo root)

| Command                 | Description                 |
| ----------------------- | --------------------------- |
| `npm run dev`           | Run API and web in parallel |
| `npm run dev:backend`   | Run only the API            |
| `npm run dev:frontend`  | Run only the web app        |
| `npm run build`         | Build all workspaces        |
| `npm test`              | Run all tests               |
| `npm run db:up`         | Start MySQL (Docker)        |
| `npm run db:down`       | Stop MySQL                  |
| `npm run db:migrate`    | Run Prisma migrations       |
| `npm run db:seed`       | Seed demo data              |
| `npm run db:studio`     | Open Prisma Studio          |

## Environment variables

See [`.env.example`](./.env.example). Key values: `DATABASE_URL`, `API_PORT`,
`CORS_ORIGIN`, `JWT_SECRET`, `VITE_API_URL`.
