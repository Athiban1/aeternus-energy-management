# Aeternus Energy implementation plan

**Goal:** Deliver a simple, database-backed solar operations application matching the four supplied reference screens.

**Architecture:** npm workspace with a React/Vite client and a modular Express API. Express serves the compiled client in production; Prisma connects to MySQL. Cookie authentication and backend roles protect all records. One Railway app service plus one MySQL service.

**Design:** Preserve the eleven sidebar entries, searchable plant inventory, five URL-addressable plant tabs, and three-column equipment cards. Use compact white surfaces, indigo actions, semantic status badges, Inter, responsive tables, and accessible dialogs. All records and metrics come from the API. Telemetry is explicitly simulated.

## Foundation
- [x] Inspect all four reference screens and the complete brief.
- [x] Scaffold workspaces, strict TypeScript, linting, formatting, test runner and production scripts.
- [x] Define MySQL models, migration, deterministic non-destructive seed and environment validation.
- [x] Establish API contract and reusable client primitives.

## Core workflows
- [x] Test and implement cookie login/logout/current user, CSRF and ADMIN/VIEWER authorization.
- [x] Plant CRUD, validation, server search/sort/pagination and overview map.
- [x] Asset CRUD and details, shared plant/global inventory with grid/table modes.
- [x] Maintenance create/edit/complete and alert acknowledge/resolve.

## Monitoring and supporting modules
- [x] Interval-based telemetry integration, portfolio metrics and 1/7/30 day charts.
- [x] Consumption, sites, users/roles, profile preferences and help.
- [x] Filtered safe CSV reports for plants, assets, energy and maintenance.

## Verification and delivery
- [x] Integration tests against a separately named test MySQL database.
- [x] Typecheck, lint, production build and browser workflow checks.
- [x] Review code for specification compliance and security/correctness.
- [x] Docker Compose, production Dockerfile and Railway configuration.
- [x] README, ER/architecture diagrams, API collection and deployment instructions.
- [ ] Commit source, push if authenticated GitHub access is available, deploy if Railway access is available, verify literal URLs.

## Validation strategy
Write failing tests before domain/API implementations. Exercise real MySQL persistence, role and CSRF restrictions, duplicate codes, invalid relationships, metric integration and CSV escaping. Use browser checks to verify the rendered forms and navigation. Record unavailable infrastructure honestly; never replace MySQL with mock persistence or invent delivery URLs.

## Constraints and decisions
- Supplied brief is the approved design and authorizes implementation immediately after planning.
- Sites hosting was inspected but cannot directly host the specified persistent Express/MySQL runtime; retain requested Railway architecture.
- Repository initially contains only reference PNG files; there is no existing source or Git history.
- Optional streaming simulation follows core completion; deterministic historical seed is required.
