# Aeternus Energy Management

A functional solar plant monitoring and asset management application built from the supplied reference screens. React and Express use a persistent MySQL database through Prisma; no browser-storage CRUD or in-memory replacement database is used.

**Delivery status:** prepared locally. GitHub push and Railway deployment are deferred at the owner's request. No live deployment URL has been claimed.

## Features

- HttpOnly JWT cookie login, bcrypt password hashing, administrator/viewer roles, CSRF checks, rate limits and validated APIs.
- Plant search, status filters, sorting, server pagination and validated CRUD with historical deletion protection.
- Five shareable plant tabs: overview/map, performance, assets, maintenance, and alerts.
- Shared global/plant asset inventory with grid/table modes, equipment details, CRUD and local illustrations.
- Scheduled maintenance, completion tracking, alert acknowledgement and resolution.
- Database-calculated dashboards, interval-based energy integration, 1/7/30-day performance, and simulated consumption.
- Site grouping, users/roles, saved profile preferences, help, and safe CSV exports.
- Responsive desktop/mobile layouts based on the references, with locally bundled Inter and equipment illustrations.

## Stack and architecture

Node.js 24 LTS · React 19 · Vite · strict TypeScript · Tailwind CSS · Radix/shadcn-style primitives · React Router · TanStack Query · React Hook Form/Zod · Recharts · Leaflet · Express 5 · Prisma 7 · MySQL 8.4 · Vitest/Supertest · Playwright.

```mermaid
flowchart LR
  Browser[React SPA] -->|Same-origin API /api/v1| Express[Express monolith]
  Express -->|Prisma| MySQL[(MySQL)]
  Express -->|Production static files| Build[client/dist]
```

```mermaid
erDiagram
  User ||--o| UserPreference : saves
  SolarPlant ||--o{ Asset : contains
  SolarPlant ||--o{ EnergyReading : records
  SolarPlant ||--o{ MaintenanceLog : schedules
  SolarPlant ||--o{ Alert : raises
  Asset o|--o{ MaintenanceLog : receives
  Asset o|--o{ Alert : triggers
```

Seven application tables: User, UserPreference, SolarPlant, Asset, EnergyReading, MaintenanceLog, Alert. Prisma migrations also maintain the standard migration history table.

## Local setup

Requires Node 24 and Docker Desktop/Compose, or an existing MySQL 8.4 server.

```bash
npm install
# Copy .env.example to .env and replace local database/JWT placeholders.
docker compose up -d
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open **http://127.0.0.1:5173**. The API runs on port 3000. Use the same hostname as APP_URL for login and mutations. On Windows, use `npm.cmd` if the PowerShell execution policy blocks npm.ps1.

The seed creates 12 plants, 72 assets, 30 days of hourly readings, 20 maintenance records and 15 alerts. Its opt-in variables and demo accounts are documented in [docs/DEMO.md](docs/DEMO.md). All telemetry is simulated; no physical devices are connected.

For an existing MySQL server, create separate `aeternus` and `aeternus_test` databases and set DATABASE_URL/TEST_DATABASE_URL. Never share a test database with production. Docker initializes the test database on its first startup.

## Environment

| Variable                                 | Purpose                                              |
| ---------------------------------------- | ---------------------------------------------------- |
| DATABASE_URL                             | MySQL connection string; only the server reads it    |
| TEST_DATABASE_URL                        | Separate database whose name contains a test segment |
| JWT_SECRET                               | Random secret of at least 32 characters              |
| APP_URL                                  | Exact allowed browser origin                         |
| PORT                                     | API port; Railway supplies this                      |
| MYSQL_PASSWORD / MYSQL_ROOT_PASSWORD     | Local Docker database initialization                 |
| DEMO_SEED_ENABLED                        | Explicit seed opt-in                                 |
| DEMO_ADMIN_EMAIL / DEMO_ADMIN_PASSWORD   | Seeded administrator                                 |
| DEMO_VIEWER_EMAIL / DEMO_VIEWER_PASSWORD | Seeded viewer                                        |
| SEED_REFERENCE_DATE                      | Optional fixed UTC seed anchor                       |
| ALLOW_PRODUCTION_DEMO_SEED               | Additional production seed opt-in                    |

Do not commit .env. Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

## Verification

```bash
npm run db:test:migrate
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
npm run start
```

Vitest/Supertest exercises real MySQL persistence and role/security boundaries. Playwright uses its own app ports (5180/3005), seeds only TEST_DATABASE_URL, and requires Google Chrome; set PLAYWRIGHT_CHANNEL=chromium after `npx playwright install chromium` if Chrome is unavailable. Do not run integration and browser tests concurrently because they share the test database. Re-run `npm test` before the browser suite for a clean test fixture.

`npm start` starts the compiled API. Set NODE_ENV=production to serve the compiled SPA through Express; production login requires HTTPS for Secure cookies. Use `npm run dev` for local HTTP review.

## Screenshots

Screenshots of the verified running application: [dashboard](docs/screenshots/dashboard.png), [plant list](docs/screenshots/plants.png), [plant overview](docs/screenshots/plant-overview.png), [performance](docs/screenshots/performance.png), [assets](docs/screenshots/plant-assets.png), and [mobile plant list](docs/screenshots/mobile-plants.png).

## API and deployment

- [API contract](docs/API_CONTRACT.md)
- [System design and API reference](docs/SYSTEM_DESIGN_AND_API.md)
- [Postman collection](docs/Aeternus.postman_collection.json)
- [Railway and GitHub handoff](docs/DEPLOYMENT.md)
- [Asset sources](docs/ASSETS.md)
- [Implementation plan](IMPLEMENTATION_PLAN.md)

## Limitations

- Seeded historical telemetry is simulated. Refreshing a chart reads MySQL; it does not generate live readings.
- Performance ratio and expected generation show N/A until validated reference inputs exist.
- Map tiles require an internet connection; all equipment illustrations and fonts are local.
- Historical telemetry tables show the latest 500 samples in a selected range; CSV exports include all matching samples.
- Plant selector lists and overview asset health currently support up to 100 records per facility/list.
- Docker and Railway configurations require validation in the owner's Docker/cloud environment; local verification uses MySQL directly.
- `npm audit --omit=dev` reports three high advisories traced to Prisma CLI's pinned `effect@3.20.0`; review a compatible Prisma update before a production rollout.
