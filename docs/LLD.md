# Low-Level Design (LLD) — Sports Venue Booking

| | |
|---|---|
| **Document** | Low-Level Design |
| **System** | Sports Venue Booking Platform |
| **Version** | 1.1 |
| **Status** | Implemented |
| **Related** | [HLD.md](./HLD.md) · [README.md](../README.md) |

---

## 1. Module Breakdown (Backend)

NestJS modules, each with a controller (HTTP), a service (business logic), and DTOs.

| Module | Responsibility |
|--------|----------------|
| `AuthModule` | Register, login, `me`; issues/verifies JWTs; password hashing. |
| `VenuesModule` | Public venue listing (filters + pagination), filter options, detail. |
| `AmenitiesModule` | Public read of the amenity catalogue (controlled vocabulary). |
| `SlotsModule` | Public read of a venue's available dates and per-date slots. |
| `BookingsModule` | Authenticated booking create/list/cancel (race-safe). |
| `AdminModule` | Admin venue CRUD, slot create/delete, all-bookings view. |
| `HealthModule` | Liveness + DB readiness probe. |
| `PrismaModule` | Shared Prisma client (DB access + transactions). |
| Guards | `JwtAuthGuard` (authentication), `RolesGuard` + `@Roles` (authorization). |

All routes are served under the global prefix **`/api`**.

---

## 2. Database Schema

### 2.1 Entity–Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ BOOKING : places
  VENUE ||--o{ SLOT : has
  SLOT ||--o{ BOOKING : "reserved by"
  VENUE ||--o{ VENUEAMENITY : offers
  AMENITY ||--o{ VENUEAMENITY : "listed by"

  USER {
    string   id PK
    string   name
    string   email UK
    string   passwordHash
    Role     role
    datetime createdAt
    datetime updatedAt
  }
  VENUE {
    string  id PK
    string  name
    string  sport
    string  city
    string  location
    int     pricePerSlot
    string  description
    string  imageUrl
    time    openTime
    time    closeTime
    float   rating
    int     ratingCount
  }
  AMENITY {
    string id PK
    string name UK
  }
  VENUEAMENITY {
    string venueId FK
    string amenityId FK
  }
  SLOT {
    string     id PK
    string     venueId FK
    datetime   startTime
    datetime   endTime
    SlotStatus status
  }
  BOOKING {
    string        id PK
    string        slotId FK
    string        userId FK
    BookingStatus status
    datetime      createdAt
  }
```

### 2.2 Enumerations

| Enum | Values |
|------|--------|
| `Role` | `USER`, `ADMIN` |
| `SlotStatus` | `AVAILABLE`, `BOOKED`, `BLOCKED` |
| `BookingStatus` | `CONFIRMED`, `CANCELLED` |

### 2.3 Tables, keys, and constraints

**User** — `id` PK (cuid); `email` **unique**; `passwordHash` (bcrypt); `role` default `USER`.

**Venue** — `id` PK; `pricePerSlot` integer (INR); `description` TEXT, `imageUrl` nullable;
`openTime`/`closeTime` as MySQL **`TIME`** (recurring time-of-day, no date); `rating`
nullable, `ratingCount` default 0. String columns carry explicit `VARCHAR` length limits.
Indexes: `@@index([sport])`, `@@index([city])`, `@@index([location])`.

**Amenity** — `id` PK; `name` **unique**. A canonical catalogue of amenities (controlled
vocabulary) so filtering and display use consistent names.

**VenueAmenity** — join table for the venue↔amenity **many-to-many**. Composite PK
`@@id([venueId, amenityId])`; both FKs **ON DELETE CASCADE**; index `@@index([amenityId])`.

**Slot** — `id` PK; `venueId` FK → Venue (**ON DELETE CASCADE**); `startTime`/`endTime`
as **`DATETIME`** — absolute UTC instants (rendered in IST), so a slot carries its date and
time together; `status` default `AVAILABLE`.
**Unique:** `@@unique([venueId, startTime])` — a venue cannot have two slots starting at the
same instant. Index: `@@index([venueId, startTime])`.

**Booking** — `id` PK; `slotId` FK → Slot (**CASCADE**); `userId` FK → User (**CASCADE**);
`status` default `CONFIRMED`. Indexes: `@@index([userId])`, `@@index([slotId])`.

> **Integrity notes:** the slot's `status` column is the single source of truth for
> availability; the unique constraint on `(venueId, startTime)` prevents duplicate slots;
> `Amenity.name` is unique so the catalogue has no near-duplicates; cascade deletes keep the
> graph consistent when a venue, slot, or amenity is removed.

---

## 3. API Specification

Base URL: `/api`. Auth via `Authorization: Bearer <jwt>`. All list endpoints paginate.

### 3.1 Auth — `/auth`
| Method | Path | Auth | Body → Response |
|--------|------|------|-----------------|
| POST | `/auth/register` | — | `{name,email,password}` → `{token, user}` |
| POST | `/auth/login` | — | `{email,password}` → `{token, user}` |
| GET | `/auth/me` | JWT | → `{ user }` |

### 3.2 Venues (public) — `/venues`
| Method | Path | Query | Response |
|--------|------|-------|----------|
| GET | `/venues` | `q, sport, city, page, limit` | `{ items, total, page, limit, totalPages }` |
| GET | `/venues/filters` | — | `{ sports[], cities[], locations[] }` |
| GET | `/venues/:id` | — | `Venue` (404 if missing) |
| GET | `/amenities` | — | `string[]` — the amenity catalogue (controlled vocabulary) |

A `Venue` carries `amenities` as a `string[]` of names, and `openTime`/`closeTime` as ISO
time-of-day instants (formatted to IST for display).

### 3.3 Slots (public) — `/venues/:venueId/slots`
| Method | Path | Query | Response |
|--------|------|-------|----------|
| GET | `/venues/:venueId/slots/dates` | — | `string[]` (IST days with availability) |
| GET | `/venues/:venueId/slots` | `date` | `Slot[]` for that IST day |

Slot `startTime`/`endTime` are ISO instants; the `date` query selects an IST calendar day.

### 3.4 Bookings (authenticated) — `/bookings`
| Method | Path | Auth | Body → Response |
|--------|------|------|-----------------|
| GET | `/bookings` | JWT | → current user's bookings |
| POST | `/bookings` | JWT | `{slotId}` → `Booking` · **409** if slot taken |
| DELETE | `/bookings/:id` | JWT | → cancelled booking · **403** if not owner · **400** if past/already cancelled |

### 3.5 Admin (ADMIN role) — `/admin`
| Method | Path | Body → Response |
|--------|------|-----------------|
| POST | `/admin/venues` | `CreateVenueDto` → `Venue` |
| PATCH | `/admin/venues/:id` | `UpdateVenueDto` → `Venue` |
| DELETE | `/admin/venues/:id` | → `{ ok }` (cascades slots/bookings) |
| POST | `/admin/venues/:venueId/slots` | `{date, slots:[{startTime,endTime}]}` (HH:mm, IST) → created slots |
| DELETE | `/admin/slots/:id` | → deletes slot (blocked if booked) |

`CreateVenueDto`/`UpdateVenueDto` take `amenities` as a `string[]`; names must exist in the
catalogue (unknown → **400**). Slot creation rejects past, overlapping, or `end ≤ start` times.
| GET | `/admin/bookings` | `page, limit` → `{ items, total, page, limit, totalPages }` |

### 3.6 Health — `/`
| Method | Path | Response |
|--------|------|----------|
| GET | `/` | `{ name, status:"ok" }` |
| GET | `/health` | `{ status, db:"up"\|"down", timestamp }` |

### 3.7 Standard error responses
| Status | Meaning |
|--------|---------|
| 400 | Validation error / invalid state (e.g., cancel past booking) |
| 401 | Missing/invalid JWT |
| 403 | Authenticated but not permitted (wrong role / not owner) |
| 404 | Resource not found |
| 409 | Conflict — slot already booked (lost race) |

---

## 4. Authentication & Authorization Design

```mermaid
flowchart TB
  Req["Incoming request"] --> JwtG{"JwtAuthGuard<br/>valid Bearer token?"}
  JwtG -- no --> E401["401 Unauthorized"]
  JwtG -- yes --> Attach["Attach user {id, role} to request"]
  Attach --> RolesG{"RolesGuard<br/>@Roles satisfied?"}
  RolesG -- no --> E403["403 Forbidden"]
  RolesG -- yes --> Handler["Controller handler"]
  Handler --> Own{"Ownership check<br/>(service, from token)"}
  Own -- fails --> E403
  Own -- ok --> Do["Execute"]
```

- **Login/Register** → bcrypt-verify/hash → sign JWT (subject = `userId`, claim = `role`).
- **`JwtAuthGuard`** validates the token and attaches `{ id, role }` to the request.
- **`RolesGuard` + `@Roles(Role.ADMIN)`** gates admin routes.
- **Ownership** (e.g., cancel) is checked **in the service against the token's user id** —
  never against a client-supplied id — closing privilege-escalation gaps.

---

## 5. Core Algorithms

### 5.1 Race-safe booking (the critical path)

Booking runs in a **single transaction** and claims the slot with a **conditional update**.
The `UPDATE ... WHERE id=? AND status='AVAILABLE'` takes an exclusive row lock, so
concurrent transactions serialize: the first flips `AVAILABLE → BOOKED`, later ones match
zero rows and are rejected.

```ts
create(userId, slotId):
  now = currentInstant
  TRANSACTION:
    claim = UPDATE slot
            SET status = 'BOOKED'
            WHERE id = slotId
              AND status = 'AVAILABLE'
              AND startTime > now                // atomic claim (row lock), not past
    if claim.count == 0:                         // nothing claimed — disambiguate
        slot = SELECT id, status, startTime WHERE id = slotId
        if slot IS NULL:                         throw 404 Not Found
        if slot.status = 'AVAILABLE' AND slot.startTime <= now:
            throw 400 Bad Request                // slot has already started
        throw 409 Conflict                       // slot exists but already booked
    booking = INSERT booking(slotId, userId, 'CONFIRMED')
    return booking
```

> Because `startTime` is an absolute `DATETIME`, the past-time check is a plain
> `startTime > now` bound on the claim — no timezone math. The claim is the only statement
> on the happy path (one `UPDATE` + one `INSERT`); the lookup runs **only** when the claim
> matches zero rows, to pick `404` (missing) vs `400` (already started) vs `409` (booked).

**Invariant:** at most one `CONFIRMED` booking exists per slot at any time. Exactly one of
N concurrent requests succeeds; the rest receive `409`.

### 5.2 Cancellation (frees the slot)

```ts
cancel(userId, bookingId, isAdmin):
  TRANSACTION:
    booking = SELECT booking (+slot) WHERE id = bookingId        // 404 if missing
    if booking.userId != userId AND not isAdmin: throw 403       // ownership
    if booking.status == 'CANCELLED':            throw 400
    if slotStart(booking.slot) < now():          throw 400       // no past cancels
    UPDATE booking SET status = 'CANCELLED'
    UPDATE slot SET status = 'AVAILABLE' WHERE id = slotId AND status = 'BOOKED'
    return booking
```

Admins pass `isAdmin = true`, bypassing the ownership check (admin override) while keeping
the past/already-cancelled guards.

---

## 6. Sequence Diagrams

### 6.1 Register / Login

```mermaid
sequenceDiagram
  actor U as User
  participant FE as SPA
  participant API as Auth API
  participant DB as MySQL

  U->>FE: submit credentials
  FE->>API: POST /auth/register or /login
  API->>DB: find user by email
  alt register
    API->>API: bcrypt.hash(password)
    API->>DB: INSERT user
  else login
    DB-->>API: user + passwordHash
    API->>API: bcrypt.compare()
    API-->>FE: 401 if mismatch
  end
  API->>API: sign JWT (sub=userId, role)
  API-->>FE: { token, user }
  FE->>FE: store token (localStorage)
```

### 6.2 Browse → Venue detail → Availability

```mermaid
sequenceDiagram
  actor U as Visitor
  participant FE as SPA
  participant API as Venues/Slots API
  participant DB as MySQL

  U->>FE: open /venues (filters)
  FE->>API: GET /venues?q&sport&city&page
  API->>DB: SELECT venues (indexed, paginated)
  API-->>FE: { items, total, totalPages }
  U->>FE: open a venue
  FE->>API: GET /venues/:id
  FE->>API: GET /venues/:id/slots/dates
  API-->>FE: available dates
  U->>FE: pick a date
  FE->>API: GET /venues/:id/slots?date=YYYY-MM-DD
  API->>DB: SELECT slots WHERE venueId, startTime in IST day
  API-->>FE: slots[] (AVAILABLE / BOOKED)
```

### 6.3 Create booking — race-safe with concurrent conflict

```mermaid
sequenceDiagram
  actor A as User A
  actor B as User B
  participant API as Bookings API
  participant DB as MySQL (row lock)

  par Simultaneous requests on the same slot
    A->>API: POST /bookings { slotId }
    B->>API: POST /bookings { slotId }
  end
  API->>DB: BEGIN (A) · UPDATE slot SET BOOKED WHERE id=? AND status=AVAILABLE AND startTime>now
  DB-->>API: A: 1 row updated (lock held)
  API->>DB: BEGIN (B) · same UPDATE  (waits for A's lock)
  API->>DB: A: INSERT booking · COMMIT
  DB-->>API: B: 0 rows updated (status now BOOKED)
  API-->>A: 201 Created (booking)
  API-->>B: 409 Conflict (slot no longer available)
```

### 6.4 Cancel booking

```mermaid
sequenceDiagram
  actor U as User
  participant FE as SPA
  participant API as Bookings API
  participant DB as MySQL

  U->>FE: cancel (confirm dialog)
  FE->>API: DELETE /bookings/:id  (Bearer JWT)
  API->>DB: SELECT booking (+slot)
  API->>API: ownership (userId==token) & not past & not cancelled
  alt checks fail
    API-->>FE: 403 / 400
  else ok
    API->>DB: UPDATE booking → CANCELLED
    API->>DB: UPDATE slot → AVAILABLE (if BOOKED)
    API-->>FE: cancelled booking
    FE->>FE: refetch bookings + availability
  end
```

### 6.5 Admin — create venue and add slots

```mermaid
sequenceDiagram
  actor Ad as Admin
  participant FE as Admin UI
  participant API as Admin API
  participant DB as MySQL

  Ad->>FE: submit venue form
  FE->>API: POST /admin/venues (Bearer JWT, role=ADMIN)
  API->>API: JwtAuthGuard + RolesGuard(ADMIN) + DTO validation
  API->>DB: INSERT venue
  API-->>FE: venue
  Ad->>FE: open slot manager, add interval
  FE->>API: POST /admin/venues/:id/slots { date, slots[] }
  API->>DB: INSERT slots (unique venueId+startTime)
  API-->>FE: created slots
```

---

## 7. Frontend Architecture

- **Routing** (React Router): public (`/`, `/venues`, `/venues/:id`, `/login`, `/register`),
  authenticated (`/bookings`), admin (`/admin/*` behind a role-gated layout).
- **Server state** (TanStack Query): venues, filters, slots, bookings — cached and
  invalidated after mutations (booking/cancel re-fetch availability).
- **Auth** (`AuthContext`): holds token + decoded user; attaches Bearer header via the API client.
- **Components**: `VenueCard`, `SlotPicker` (date → times, booking), `Pagination`,
  `ConfirmDialog`, admin `VenueFormDialog` / `SlotManagerDialog`.
- **Design system**: Tailwind + shadcn/ui (Radix), CSS-variable theme (`index.css`),
  Fraunces serif display + Inter body, accessible focus/motion handling.

```mermaid
flowchart LR
  Router --> Public["Public pages"]
  Router --> Auth["Auth-gated (My Bookings)"]
  Router --> Admin["Role-gated (Admin)"]
  Public & Auth & Admin --> RQ["TanStack Query cache"]
  RQ --> ApiClient["API client (Bearer)"]
  ApiClient --> API["NestJS /api"]
  AuthCtx["AuthContext (token/user)"] --> ApiClient
```

---

## 8. Validation & Error Handling

- **DTO validation** via `class-validator` (e.g., `CreateVenueDto`, `UpdateVenueDto`,
  `QueryVenuesDto`): types, lengths, `HH:mm` patterns for times; invalid input → `400`.
- **Guards** short-circuit with `401`/`403` before handlers run.
- **Services** throw typed Nest exceptions (`NotFound`, `Conflict`, `Forbidden`,
  `BadRequest`) mapped to the status codes in §3.7.
- **CORS** restricted to the configured web origin(s).

---

## 9. Testing Strategy

| Layer | Framework | Coverage |
|-------|-----------|----------|
| Backend (33) | Jest | auth, venues (filters + pagination), slots, **race-safe booking/cancel**, admin ops. |
| Frontend (18) | Vitest + RTL | price/time formatting, debounce hook, pagination, confirm dialog, venue card. |

The booking suite asserts the concurrency invariant (one success, rest `409`) and the
ownership/past-booking guards on cancel.

---

_See [HLD.md](./HLD.md) for scope, assumptions, architecture, and future scope._
