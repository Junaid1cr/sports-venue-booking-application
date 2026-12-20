# High-Level Design (HLD) — Sports Venue Booking

| | |
|---|---|
| **Document** | High-Level Design |
| **System** | Sports Venue Booking Platform |
| **Version** | 1.1 |
| **Status** | Implemented |
| **Related** | [LLD.md](./LLD.md) · [README.md](../README.md) |

---

## 1. Overview

Sports Venue Booking is a full-stack web application that lets users discover
sports venues, check **live slot availability**, and reserve time slots, with a
role-based **admin dashboard** for managing venues, slots, and bookings. The core
design challenge is **safe concurrent booking** — a single slot must never be
double-booked, even under simultaneous requests.

The system is a monorepo: a **React (Vite)** single-page app, a **NestJS** REST
API, and a **MySQL** database, with each tier deployed independently.

---

## 2. Objectives

- Let users find venues quickly (search, sport/city filters, pagination).
- Show real-time availability per date and allow booking an open slot.
- Guarantee **no double-booking** under concurrency.
- Provide authenticated users a "My Bookings" view with cancellation.
- Provide admins full CRUD over venues, slot management, and booking visibility.
- Be reproducible locally (Docker) and deployable to managed cloud tiers.

---

## 3. Scope

### 3.1 In scope
- Email/password authentication with JWT; `USER` and `ADMIN` roles.
- Venue discovery: free-text search, filter by sport and city, pagination.
- Venue detail with date-driven slot availability.
- Race-safe slot booking and booking cancellation (with ownership checks).
- Admin: venue create/update/delete, per-date slot create/delete, view all bookings.
- Automated tests (backend unit + frontend component), containerization, deployment.

### 3.2 Out of scope
- Online payments / refunds / invoicing.
- Image/file uploads to owned storage (images are referenced by URL — see Assumptions).
- Real-time push (WebSockets); availability refreshes on request/refetch.
- Multi-tenant venue ownership (venues are platform-managed by admins).
- Email/SMS notifications, password reset, social/OAuth login.
- Ratings/reviews write path (ratings are seeded, read-only).
- Recurring bookings, group bookings, waitlists, calendar sync.

---

## 4. Functional Requirements

| ID | Requirement |
|----|-------------|
| FR-1 | A visitor can browse a paginated list of venues and filter by search text, sport, and city. |
| FR-2 | A visitor can open a venue to view details, amenities, timing, location (map), and ratings. |
| FR-3 | A visitor can select a date and see that day's slots with availability status. |
| FR-4 | A user can register and log in; a JWT is issued and stored client-side. |
| FR-5 | An authenticated user can book an **available** slot; the slot becomes unavailable. |
| FR-6 | Two concurrent bookings for the same slot result in exactly **one** success and one `409`. |
| FR-7 | A user can view their bookings and **cancel** an upcoming (not past) booking, freeing the slot. |
| FR-8 | A user can only cancel **their own** bookings (ownership derived from the token, not the body). |
| FR-9 | An admin can create, update, and delete venues. |
| FR-10 | An admin can add and remove slots for a venue on a given date; booked slots cannot be deleted. |
| FR-11 | An admin can view all bookings (paginated) and cancel any booking (admin override). |
| FR-12 | The API exposes a health endpoint reporting service and database status. |

---

## 5. Non-Functional Requirements

| Category | Requirement |
|----------|-------------|
| **Correctness** | Booking is serialized per slot; no double-booking under concurrency. |
| **Security** | Passwords hashed (bcrypt); routes protected by JWT + role guards; authorization never trusts client-supplied identity. |
| **Performance** | Indexed lookups on venue filters and slot/date; pagination on all list endpoints. |
| **Portability** | Full stack runs via `docker-compose`; 12-factor config via env vars. |
| **Accessibility** | Semantic HTML, focus states, keyboard paths, `prefers-reduced-motion` respected. |
| **Maintainability** | Modular NestJS structure, DTO validation, typed client, automated tests. |
| **Observability** | Health endpoint with DB probe; structured HTTP error responses. |

---

## 6. Assumptions


- **Slot granularity** is fixed 1-hour intervals, seeded per venue (06:00–22:00 by default).
- **Images** are stored as **URL references** (`Venue.imageUrl`), not uploaded binaries.
  External/CDN URLs (e.g. Unsplash) are acceptable for the demo; the DB-side pattern
  (store a URL, not a BLOB) matches production. Owned object storage is future scope.
- **Ratings** (`rating`, `ratingCount`) are seeded demo values; there is no review write path.
- **Admin accounts** are provisioned by seeding/DB promotion, not self-service.
- **Pricing** is a whole-number INR amount per slot (`pricePerSlot`), no taxes/fees.
- **Time handling**: slot `startTime`/`endTime` are stored as absolute `DATETIME` instants (UTC), rendered in IST; venue `openTime`/`closeTime` are recurring `TIME` values. Amenities are a normalized catalogue (`Amenity` + `VenueAmenity`), not a CSV string.
- A single API instance is assumed; the booking guarantee relies on the database row lock, which also holds for horizontal scaling.

---

## 7. High-Level Architecture

```mermaid
flowchart LR
  subgraph Client["Browser (SPA)"]
    UI["React + Vite<br/>TanStack Query · React Router · Tailwind"]
  end

  subgraph API["NestJS REST API"]
    direction TB
    Guard["JWT + Roles Guards"]
    Modules["Auth · Venues · Slots · Bookings · Admin · Health"]
    Prisma["Prisma ORM"]
    Guard --> Modules --> Prisma
  end

  DB[("MySQL 8")]

  UI -- "HTTPS / JSON<br/>Bearer JWT" --> Guard
  Prisma -- "SQL (pooled, transactional)" --> DB
```

- **Presentation tier** — SPA; all state via REST, auth token in `localStorage`.
- **Application tier** — NestJS modules; guards enforce authentication/authorization;
  Prisma mediates all DB access; business rules (booking safety) live in services.
- **Data tier** — MySQL; integrity enforced by constraints, uniqueness, and row locks.

---

## 8. Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui (Radix), TanStack Query, React Router |
| Backend | NestJS, TypeScript, Passport-JWT, class-validator |
| ORM / DB | Prisma, MySQL 8 |
| Auth | JWT (Bearer), bcrypt |
| Testing | Jest (backend), Vitest + React Testing Library (frontend) |
| Tooling | npm workspaces, Docker / Docker Compose |
| Hosting | Vercel (web) · Render (API) · Railway (MySQL) |

---

## 9. Deployment Architecture

```mermaid
flowchart LR
  User(("User")) -->|HTTPS| Vercel["Vercel<br/>(static SPA + CDN)"]
  Vercel -->|"VITE_API_URL<br/>HTTPS + CORS"| Render["Render<br/>(NestJS API container)"]
  Render -->|"DATABASE_URL<br/>TCP (public proxy)"| Railway["Railway<br/>(managed MySQL)"]
  Render -. "prisma migrate deploy<br/>on start" .-> Railway
```

- **Vercel** builds the Vite app and serves `dist/` from its CDN (SPA rewrite to `index.html`).
- **Render** runs the API; migrations are applied automatically on start.
- **Railway** provides managed MySQL, reached via its public TCP proxy.
- Configuration is injected via environment variables (`DATABASE_URL`, `JWT_SECRET`,
  `CORS_ORIGIN`, `VITE_API_URL`); no secrets in source.

---

## 10. Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Transactional conditional update** for booking | Guarantees atomic "claim if available" using a row lock — simplest correct primitive against double-booking. |
| **Authorization from the token, never the body** | Prevents horizontal privilege escalation; ownership is derived from the JWT subject. |
| **Prisma + MySQL** | Type-safe data access, migrations, and a mandated relational engine. |
| **Stateless JWT auth** | Horizontally scalable API with no server-side session store. |
| **URL-reference images** | Correct DB pattern (reference, not BLOB); defers storage infra. |
| **Monorepo + npm workspaces** | Single install/test/run surface; shared tooling. |

---

## 11. Future Scope

- **Payments**: integrate a provider (e.g. Stripe) for paid bookings, refunds on cancel.
- **Owned image storage**: direct-to-S3/R2/Cloudinary uploads via presigned URLs.
- **Reviews & ratings** write path with moderation.
- **Real-time availability** via WebSockets / SSE instead of refetch.
- **Notifications**: email/SMS confirmations and reminders; password reset; OAuth.
- **Venue-owner multi-tenancy** with per-owner dashboards and settlement.
- **Recurring / group bookings**, waitlists, and configurable slot templates.
- **Observability**: structured logging, metrics, tracing, and alerting.

---

_See [LLD.md](./LLD.md) for the data model, API specification, algorithms, and sequence diagrams._
