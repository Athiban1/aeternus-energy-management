# Aeternus Energy — System Design, Implementation & API Reference

## 1. Overview & Task Objective

**Aeternus Energy** is a full-stack **Solar Plant Monitoring and Asset Management** web application built as a modular monolith using an npm workspace (`client` + `server`) backed by **MySQL** and **Prisma**.

The system enables operations teams to monitor solar power plants, track equipment inventories, analyze generation vs. consumption telemetry, schedule and complete maintenance, manage operational alerts, export CSV reports, and administer role-based access (`ADMIN` vs `VIEWER`).

> **Note on Telemetry:** Power, consumption, irradiance, and module temperature readings are explicitly labeled as **simulated telemetry** (`source: "SIMULATED"`). No physical SCADA/hardware integrations are performed.

---

## 2. System Architecture

The application uses a **modular monolithic architecture** split into two npm workspaces under a single repository:

- **`client/`**: React 19 + TypeScript + Vite SPA. In development, Vite proxies `/api` requests to the Express server (`127.0.0.1:3000` by default).
- **`server/`**: Express 5 + TypeScript REST API using Prisma 7 (`@prisma/adapter-mariadb`) connected to MySQL 8.4. In production (`NODE_ENV=production`), Express serves the compiled `client/dist` static bundle and falls back to `index.html` for client-side routing.

```mermaid
flowchart LR
    Browser["Browser (React 19 + Vite SPA)"]
    API["Express 5 REST API (/api/v1)"]
    Auth["Auth & Security Middleware\n(Helmet, Rate Limit, CSRF, JWT Cookie)"]
    Services["Domain Services\n(Energy Integration, Performance, Relations)"]
    Prisma["Prisma ORM 7\n(@prisma/adapter-mariadb)"]
    MySQL[("MySQL 8.4 Database")]

    Browser -- "HTTPS / JSON + HttpOnly Cookie\nX-Requested-With: XMLHttpRequest" --> API
    API --> Auth --> Services --> Prisma --> MySQL
    API -- "NODE_ENV=production\nStatic client/dist" --> Browser
```

### Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript (strict), Vite 7, Tailwind CSS v4, React Router v7, TanStack Query v5, React Hook Form + Zod, Lucide React, Recharts 3, Leaflet / React-Leaflet, Sonner |
| **Backend** | Node.js (v24), Express 5, TypeScript, Zod 4, JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `helmet`, `express-rate-limit` |
| **Database** | MySQL 8.4, Prisma 7 (`@prisma/client` + `@prisma/adapter-mariadb`) |
| **Testing & Tooling** | Vitest, Supertest, Playwright, ESLint, Prettier |

---

## 3. Database Design (MySQL + Prisma)

Defined in [`server/prisma/schema.prisma`](../server/prisma/schema.prisma), the schema enforces referential integrity, unique business keys, enum constraints, and query indexes:

```mermaid
erDiagram
    User ||--o| UserPreference : "has"
    SolarPlant ||--o{ Asset : "owns"
    SolarPlant ||--o{ EnergyReading : "records"
    SolarPlant ||--o{ MaintenanceLog : "schedules"
    SolarPlant ||--o{ Alert : "raises"
    Asset ||--o{ MaintenanceLog : "serviced in"
    Asset ||--o{ Alert : "triggers"
```

### Models & Key Constraints

1. **`User`**: `id` (cuid), `name`, `email` (unique), `passwordHash` (bcrypt, never returned by API), `role` (`ADMIN` | `VIEWER`), timestamps.
2. **`UserPreference`**: `userId` (unique FK → `User`, `onDelete: Cascade`), `compact` (boolean), `preferredTheme` (`"light"`), `preferredTimeRange` (`1` | `7` | `30`).
3. **`SolarPlant`**: `id`, `plantCode` (unique), `name`, `description`, `location`, `latitude` (`Decimal(10,7)`), `longitude` (`Decimal(10,7)`), `capacityMWp` (`Decimal(12,4)`), `commissionedDate`, `status` (`OPERATIONAL` | `MAINTENANCE` | `OFFLINE` | `UNDER_CONSTRUCTION`). Indexed on `(status, name)` and `(location)`.
4. **`Asset`**: `id`, `plantId` (FK → `SolarPlant`, `onDelete: Restrict`), `name`, `serialNumber` (unique), `type` (`SOLAR_PANEL` | `INVERTER` | `BATTERY_STORAGE` | `MONITORING_DEVICE` | `TRANSFORMER` | `ENERGY_METER`), `status` (`OPERATIONAL` | `UNDER_MAINTENANCE` | `FAULTY` | `OFFLINE`), `location`, `installationDate`, `manufacturer`, `model`, `specifications`, `imageUrl`, `lastActivity`. Indexed on `(plantId, type, status)` and `(status)`.
5. **`EnergyReading`**: `id`, `plantId` (FK → `SolarPlant`, `onDelete: Restrict`), `timestamp` (`DateTime(3)`), `powerMW` (`Decimal(12,5)`), `consumptionMW` (`Decimal(12,5)`), `intervalMinutes` (default `60`), `irradiance` (`Decimal(9,3)`), `moduleTemperature` (`Decimal(7,3)`), `source` (`"SIMULATED"`). Unique composite key on `(plantId, timestamp)`; indexed on `(timestamp)`.
6. **`MaintenanceLog`**: `id`, `plantId` (FK → `SolarPlant`, `onDelete: Restrict`), `assetId` (nullable FK → `Asset`, `onDelete: Restrict`), `title`, `type` (`PREVENTIVE` | `CORRECTIVE` | `INSPECTION`), `technician`, `scheduledDate`, `completedDate`, `status` (`SCHEDULED` | `IN_PROGRESS` | `COMPLETED` | `CANCELLED`), `notes`.
7. **`Alert`**: `id`, `plantId` (FK → `SolarPlant`, `onDelete: Restrict`), `assetId` (nullable FK → `Asset`, `onDelete: Restrict`), `title`, `description`, `severity` (`INFO` | `WARNING` | `CRITICAL`), `status` (`OPEN` | `ACKNOWLEDGED` | `RESOLVED`), `acknowledgedAt`, `resolvedAt`.

### Deterministic Seeding

[`server/prisma/seed.ts`](../server/prisma/seed.ts) idempotently populates (`upsert` / `createMany` with `skipDuplicates`):
- 2 demo accounts (`ADMIN` and `VIEWER`, configured via `DEMO_*` env variables)
- 12 solar plants (`SPL-7890` through `SPL-7901`) across Indian locations with coordinates
- 72 equipment assets (6 per plant across all 6 asset categories)
- 30 days × 24 hours of simulated hourly `EnergyReading` records per plant
- 20 maintenance logs and 16 alerts across the portfolio

---

## 4. Core Engineering & Domain Logic

### Interval-Based Energy Integration ([`server/src/services/energy.ts`](../server/src/services/energy.ts))
- Each `EnergyReading` represents mean power (`powerMW`, `consumptionMW`) over the preceding `intervalMinutes` ending at `timestamp`.
- `aggregateEnergy(readings, from, to)` clips each reading's `[timestamp - intervalMinutes, timestamp]` window to the requested `[from, to]` UTC range and integrates `MW × hours = MWh`. Missing samples contribute `0` rather than interpolating fake data.
- `performanceRatio` and `expectedEnergyMWh` are explicitly returned as `null` (rendered as `N/A` in the UI) because reference irradiation baselines are not fabricated.

### Referential Integrity & Business Rules
- **Plant–Asset Ownership** ([`server/src/services/relationships.ts`](../server/src/services/relationships.ts)): `checkPlantAsset(plantId, assetId)` verifies that any referenced `assetId` belongs to the specified `plantId` before creating or updating maintenance logs and alerts.
- **Asset Reassignment Guard**: `PATCH /assets/:id` returns `409 Conflict` if an admin tries to move an asset with existing maintenance logs or alerts to another plant.
- **Deletion Protection**: Foreign keys use `onDelete: Restrict`, and Prisma error `P2003` maps cleanly to `409 Conflict` (`"This record has related assets or historical records and cannot be deleted"`).
- **Alert State Machine**: Alerts transition `OPEN → ACKNOWLEDGED → RESOLVED` (or `OPEN → RESOLVED`). Re-acknowledging a `RESOLVED` alert is rejected with `409 Conflict`.
- **Last-Admin Protection**: `PATCH /users/:id` and `DELETE /users/:id` run inside a `Serializable` Prisma transaction to prevent demoting or deleting the sole remaining `ADMIN`.
- **Serialization Normalization** ([`server/src/utils/http.ts`](../server/src/utils/http.ts)): `normalize()` recursively converts `Prisma.Decimal` values to JS numbers and `Date` instances to ISO-8601 strings.

---

## 5. Security Architecture

Implemented across [`server/src/app.ts`](../server/src/app.ts), [`server/src/middleware/auth.ts`](../server/src/middleware/auth.ts), and [`server/src/routes/auth.ts`](../server/src/routes/auth.ts):

- **Authentication**: Password verification via `bcrypt` (cost factor 12; unknown emails still run a dummy `bcrypt.compare` to avoid timing side-channels). Issues an `HS256` JWT (8-hour expiry, `iss: "aeternus-energy"`, `aud: "aeternus-web"`) stored in an `HttpOnly`, `SameSite=Lax` cookie (`aeternus_session`, `Secure` in production).
- **Authorization**: `authenticate` verifies the JWT and ensures the user still exists in MySQL; `admin` middleware enforces `role === 'ADMIN'` on all administrative mutations.
- **CSRF Protection**: All non-`GET/HEAD/OPTIONS` requests under `/api/v1` require `X-Requested-With: XMLHttpRequest`, validate `Origin` against `APP_URL`, and reject `Sec-Fetch-Site: cross-site`.
- **HTTP Hardening & Rate Limiting**: `helmet` configures a strict CSP (`'self'`, OpenStreetMap tiles for Leaflet); global API rate limit is 300 req/min, with `/auth/login` tightened to 20 failed attempts per 15 minutes.
- **Input Validation**: Every body and query parameter is validated with Zod schemas ([`server/src/validators/schemas.ts`](../server/src/validators/schemas.ts)); environment variables are validated at startup ([`server/src/config/env.ts`](../server/src/config/env.ts)).
- **CSV Formula Injection Protection**: `csvValue()` prefixes values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote `'`, and prepends a UTF-8 BOM (`\uFEFF`) for Excel compatibility.

---

## 6. Frontend Architecture (`client/`)

- **Routing & Code Structure** ([`client/src/App.tsx`](../client/src/App.tsx)):
  - Public: `/login`
  - Protected (`<Protected><Layout/></Protected>`): `/dashboard`, `/performance`, `/consumption`, `/plants`, `/plants/:plantId` (with URL `?tab=overview|performance|assets|maintenance|alerts`), `/assets`, `/sites`, `/users`, `/reports`, `/alerts`, `/settings`, `/help`.
- **Data Fetching** ([`client/src/services/api.ts`](../client/src/services/api.ts)):
  - Central `api<T>()` wrapper sends `credentials: 'include'` and `X-Requested-With: XMLHttpRequest` to `/api/v1`.
  - `useApi()` wraps TanStack Query with optional 60-second polling (`refresh = true`) on dashboard/monitoring views; `useSave()` invalidates queries and triggers toast feedback via `sonner`.
- **Component Reuse**: `<Assets plantId={...} />`, `<Maintenance plantId={...} />`, `<Alerts plantId={...} />`, and `<Performance />` are shared between global routes and plant-detail tabs.
- **Branding**: Uses `/aeternus_logo.png` (sourced from [`aeternus_logo.png`](../aeternus_logo.png)) in the sidebar (`Layout.tsx`) and login view (`Auth.tsx`), automatically cropping to the circular emblem when the sidebar is collapsed and inverting to white on the dark login story panel.

---

## 7. Complete REST API Reference

**Base URL:** `/api/v1` (all routes are also aliased under `/api`).

**Standard Response Envelope:**
- **Success:** `{ "success": true, "data": T, "pagination"?: { "page": number, "limit": number, "total": number, "totalPages": number } }`
- **Error:** `{ "success": false, "message": string, "errors"?: Array<{ "field": string, "message": string }> }`
- **Pagination defaults:** `page=1`, `limit=10` (capped at `100`), `order=asc|desc`.

### 7.1 Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Verifies MySQL connectivity (`SELECT 1`). Returns `{ status: "healthy", database: "connected", version: "1.0.0" }` or `503`. |

### 7.2 Authentication
| Method | Endpoint | Access | Parameters / Body | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/login` | Public + CSRF | Body: `{ email, password }` | Validates credentials, sets `HttpOnly` `aeternus_session` cookie (8h), returns public `User`. Rate-limited (20 fails / 15m). |
| `POST` | `/api/v1/auth/logout` | Public + CSRF | — | Clears `aeternus_session` cookie. |
| `GET` | `/api/v1/auth/me` | Authenticated | — | Returns the currently signed-in `User` with `preferences`. |

### 7.3 Dashboard, Performance & Telemetry
| Method | Endpoint | Access | Parameters / Body | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/dashboard` | Authenticated | — | Portfolio KPIs (`totalPlants`, `capacityMWp`, `currentPowerMW`, `todayEnergyMWh`, `operationalPlants`, `offlinePlants`, `maintenanceAssets`, `criticalAlerts`, `unreadAlerts`), charts (`statusDistribution`, `dailyPower`, `weeklyEnergy`, `plantComparison`), and recent 5 alerts & maintenance logs. |
| `GET` | `/api/v1/dashboard/summary` | Authenticated | — | Alias returning the same payload as `GET /dashboard`. |
| `GET` | `/api/v1/dashboard/generation` | Authenticated | Query: `days` (`1`\|`7`\|`30`), `from`, `to` (`YYYY-MM-DD`) | Portfolio generation & consumption performance series for the requested UTC window. |
| `GET` | `/api/v1/dashboard/plant-status` | Authenticated | — | Plant counts grouped by `status`. |
| `GET` | `/api/v1/dashboard/recent-activity` | Authenticated | — | Latest 5 alerts and 5 maintenance logs. |
| `GET` | `/api/v1/performance` | Authenticated | Query: `plantId`, `days` (`1`\|`7`\|`30`), `from`, `to` | Aggregated `energyMWh`, `consumptionMWh`, `netEnergyMWh`, `currentPowerMW`, `peakPowerMW`, `irradiance`, `moduleTemperature`, `daily`, `power`, `comparison`, `readings` (up to 500), `source: "SIMULATED"`. |
| `GET` | `/api/v1/telemetry` | Authenticated | Query: `plantId`, `days`, `from`, `to`, `page`, `limit` | Paginated raw `EnergyReading` rows ordered by `timestamp desc`. |
| `POST` | `/api/v1/telemetry` | `ADMIN` + CSRF | Body: `{ plantId, timestamp, powerMW, consumptionMW, intervalMinutes, irradiance?, moduleTemperature?, source? }` | Inserts a simulated `EnergyReading` (future timestamps >60s ahead rejected). Returns `201`. |

### 7.4 Solar Plants
| Method | Endpoint | Access | Parameters / Body | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/plants` | Authenticated | Query: `q`, `status`, `sort` (`name`\|`location`\|`capacityMWp`\|`status`\|`updatedAt`\|`plantCode`), `order`, `page`, `limit` | Paginated plant list enriched with `currentPowerMW`, `telemetryUpdatedAt`, and `todayEnergyMWh`. |
| `POST` | `/api/v1/plants` | `ADMIN` + CSRF | Body: `{ name, plantCode, description?, location, latitude?, longitude?, capacityMWp, commissionedDate?, status }` | Creates a new solar plant (`plantCode` unique). Returns `201`. |
| `GET` | `/api/v1/plants/:id` | Authenticated | Path: `id` | Returns plant details enriched with live metrics. |
| `PATCH` | `/api/v1/plants/:id` | `ADMIN` + CSRF | Body: partial plant fields | Updates a plant's attributes. |
| `DELETE` | `/api/v1/plants/:id` | `ADMIN` + CSRF | Path: `id` | Deletes a plant. Returns `409 Conflict` if assets, telemetry, maintenance, or alerts exist. |
| `GET` | `/api/v1/plants/:id/overview` | Authenticated | Path: `id` | Plant details + metrics + `assetHealth` counts grouped by asset status. |
| `GET` | `/api/v1/plants/:id/performance` | Authenticated | Query: `days`, `from`, `to` | Plant-specific performance analytics and readings. |
| `GET` | `/api/v1/plants/:id/assets` | Authenticated | Query: `q`, `type`, `status`, `page`, `limit`, `order` | Paginated assets belonging to plant `:id`. |
| `GET` | `/api/v1/plants/:id/maintenance` | Authenticated | Query: `assetId`, `type`, `status`, `page`, `limit` | Paginated maintenance records for plant `:id`. |
| `GET` | `/api/v1/plants/:id/alerts` | Authenticated | Query: `severity`, `status`, `page`, `limit` | Paginated alerts for plant `:id`. |

### 7.5 Assets
| Method | Endpoint | Access | Parameters / Body | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/assets` | Authenticated | Query: `q`, `plantId`, `type`, `status`, `page`, `limit`, `order` | Paginated global asset list (`q` matches `name` or `serialNumber`). |
| `POST` | `/api/v1/assets` | `ADMIN` + CSRF | Body: `{ plantId, name, serialNumber, type, status, location, installationDate?, manufacturer?, model?, specifications?, imageUrl?, lastActivity? }` | Creates equipment linked to `plantId` (`serialNumber` unique). Returns `201`. |
| `GET` | `/api/v1/assets/:id` | Authenticated | Path: `id` | Returns asset with `plant`, full `maintenanceRecords`, and latest 20 `alerts`. |
| `PATCH` | `/api/v1/assets/:id` | `ADMIN` + CSRF | Body: partial asset fields | Updates asset; returns `409` if moving `plantId` when historical records exist. |
| `DELETE` | `/api/v1/assets/:id` | `ADMIN` + CSRF | Path: `id` | Deletes asset (`409` if referenced by maintenance/alerts). |

### 7.6 Maintenance Logs
| Method | Endpoint | Access | Parameters / Body | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/maintenance` | Authenticated | Query: `plantId`, `assetId`, `type`, `status`, `page`, `limit` | Paginated maintenance records ordered by `scheduledDate desc`. |
| `POST` | `/api/v1/maintenance` | `ADMIN` + CSRF | Body: `{ plantId, assetId?, title, type, technician, scheduledDate, completedDate?, status?, notes? }` | Creates maintenance record; verifies `assetId` belongs to `plantId`; auto-manages `completedDate`. Returns `201`. |
| `PATCH` | `/api/v1/maintenance/:id` | `ADMIN` + CSRF | Body: partial maintenance fields | Updates maintenance log and recalculates `completedDate` if status changes. |
| `DELETE` | `/api/v1/maintenance/:id` | `ADMIN` + CSRF | Path: `id` | Deletes a maintenance log. |

### 7.7 Alerts
| Method | Endpoint | Access | Parameters / Body | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/alerts` | Authenticated | Query: `plantId`, `severity`, `status`, `page`, `limit` | Paginated alerts ordered by `createdAt desc`. |
| `POST` | `/api/v1/alerts` | `ADMIN` + CSRF | Body: `{ plantId, assetId?, title, description, severity }` | Creates an alert (validates `assetId` belongs to `plantId`). Returns `201`. |
| `PATCH` | `/api/v1/alerts/:id` | `ADMIN` + CSRF | Body: `{ status: "ACKNOWLEDGED" \| "RESOLVED" }` | Transitions alert status and stamps `acknowledgedAt` / `resolvedAt`. |
| `PATCH` | `/api/v1/alerts/:id/acknowledge` | `ADMIN` + CSRF | Path: `id` | Marks alert `ACKNOWLEDGED` (rejects with `409` if already `RESOLVED`). |
| `PATCH` | `/api/v1/alerts/:id/resolve` | `ADMIN` + CSRF | Path: `id` | Marks alert `RESOLVED` (sets both `acknowledgedAt` and `resolvedAt` if unset). |

### 7.8 Users, Roles & Preferences
| Method | Endpoint | Access | Parameters / Body | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/users` | Authenticated | — | Lists all users (public fields + preferences, sorted by `name asc`). |
| `POST` | `/api/v1/users` | `ADMIN` + CSRF | Body: `{ name, email, password (12–72 chars), role }` | Creates a user with `bcrypt` hash and default preferences. Returns `201`. |
| `PATCH` | `/api/v1/users/:id` | `ADMIN` + CSRF | Body: `{ role: "ADMIN" \| "VIEWER" }` | Updates user role (`409` if demoting the last `ADMIN`). |
| `DELETE` | `/api/v1/users/:id` | `ADMIN` + CSRF | Path: `id` | Deletes user (`409` if deleting the last `ADMIN`). |
| `GET` | `/api/v1/users/me/preferences` | Authenticated | — | Returns current user's preferences (or defaults). |
| `PATCH` | `/api/v1/users/me/preferences` | Authenticated + CSRF | Body: `{ compact?, preferredTheme?, preferredTimeRange? }` | Upserts current user's display preferences. |
| `PATCH` | `/api/v1/users/me/profile` | Authenticated + CSRF | Body: `{ name?, preferences? }` | Updates current user's name and/or preferences. |
| `PATCH` | `/api/v1/profile` | Authenticated + CSRF | Body: `{ name?, preferences? }` | Top-level alias for `PATCH /users/me/profile`. |

### 7.9 CSV Reports
| Method | Endpoint | Access | Parameters | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/reports/:type` | Authenticated | Path `type`: `plants` \| `assets` \| `energy` \| `generation` \| `maintenance`<br>Query: `plantId?`, `days?`, `from?`, `to?` | Streams a formula-injection-safe UTF-8 CSV download (`aeternus-{type}.csv`). `energy` and `generation` share the interval-clipped energy export. |

---

## 8. Verification & Local Commands

From the repository root [`package.json`](../package.json):

- `npm run dev` — Runs API (`tsx watch`) and Vite client concurrently.
- `npm run build` — Generates Prisma client and builds both `client` and `server`.
- `npm run typecheck` — Strict TypeScript check across all workspaces.
- `npm run lint` — ESLint across `client/src`, `server/src`, `server/prisma`, and `server/tests`.
- `npm test` — Vitest unit tests (`server/tests/energy.test.ts`) + MySQL integration tests (`server/tests/api.test.ts` when `TEST_DATABASE_URL` is configured).
- `npm run test:e2e` — Playwright end-to-end browser workflow suite (`e2e/workflows.spec.ts`).
