# Aeternus Energy Management

Solar plant monitoring and asset management application built with React 19, Express 5, Prisma 7, and MySQL 8.4.

## Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Recharts, Leaflet
- **Backend:** Node.js 24 LTS, Express 5, Prisma 7, MySQL 8.4, Zod, JWT (`HttpOnly` cookie auth)
- **Testing:** Vitest, Supertest, Playwright

## Quick start

1. Ensure Node.js 24 and MySQL 8.4 are running, and create the app and test databases:

```sql
CREATE DATABASE aeternus CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE aeternus_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'aeternus'@'127.0.0.1' IDENTIFIED BY 'choose-a-local-password';
GRANT ALL PRIVILEGES ON aeternus.* TO 'aeternus'@'127.0.0.1';
GRANT ALL PRIVILEGES ON aeternus_test.* TO 'aeternus'@'127.0.0.1';
```

2. Copy `.env.example` to `.env`, update `DATABASE_URL`, `TEST_DATABASE_URL`, and `JWT_SECRET`, then run:

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

3. Open **http://127.0.0.1:5173** (API runs on port `3000`; use `127.0.0.1` to match `APP_URL`). Demo credentials are in [docs/DEMO.md](docs/DEMO.md).

## Scripts

```bash
npm run dev              # Start API (:3000) and Vite client (:5173)
npm run typecheck        # Typecheck client and server
npm run lint             # Run ESLint
npm run db:test:migrate  # Apply migrations to TEST_DATABASE_URL
npm run test             # Run Vitest/Supertest integration tests
npm run test:e2e         # Run Playwright end-to-end tests
npm run build            # Generate Prisma client and build client + server
npm run start            # Start compiled production server
```

## Documentation

- [Demo accounts & walkthrough](docs/DEMO.md)
- [Railway deployment guide](docs/DEPLOYMENT.md)
- [System design & API reference](docs/SYSTEM_DESIGN_AND_API.md)
- [API contract](docs/API_CONTRACT.md)
- [Postman collection](docs/Aeternus.postman_collection.json)
- [Asset sources](docs/ASSETS.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
