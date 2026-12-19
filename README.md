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
| Tooling   | pnpm workspaces, Docker Compose, Jest / Vitest     |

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
- pnpm 9 (`corepack enable && corepack prepare pnpm@9.15.0 --activate`)
- Docker + Docker Compose (for local MySQL)

## Getting started

```bash
# 1. Install dependencies
pnpm install

# 2. Create your local env file
cp .env.example .env

# 3. Start MySQL
pnpm db:up

# 4. Apply the schema and seed demo venues/slots
pnpm db:migrate
pnpm db:seed

# 5. Run API + web together
pnpm dev
```

- API: http://localhost:4000/api (health: `/api/health`)
- Web: http://localhost:5173

## Useful scripts (run from the repo root)

| Command            | Description                              |
| ------------------ | ---------------------------------------- |
| `pnpm dev`         | Run API and web in parallel              |
| `pnpm dev:backend` | Run only the API                         |
| `pnpm dev:frontend`| Run only the web app                     |
| `pnpm build`       | Build all workspaces                     |
| `pnpm test`        | Run all tests                            |
| `pnpm db:up`       | Start MySQL (Docker)                     |
| `pnpm db:down`     | Stop MySQL                               |
| `pnpm db:migrate`  | Run Prisma migrations                    |
| `pnpm db:seed`     | Seed demo data                           |
| `pnpm db:studio`   | Open Prisma Studio                       |

## Environment variables

See [`.env.example`](./.env.example). Key values: `DATABASE_URL`, `API_PORT`,
`CORS_ORIGIN`, `JWT_SECRET`, `VITE_API_URL`.
