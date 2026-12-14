# Railway deployment handoff

The source is prepared for a single Express application service and a separate persistent MySQL service. No cloud deployment has been performed. GitHub and Railway account connection are intentionally left to the owner.

## 1. Push the repository

Create an empty GitHub repository named `aeternus-energy-management`, then run from this directory:

```bash
git remote add origin https://github.com/YOUR_ACCOUNT/aeternus-energy-management.git
git push -u origin main
```

If a remote already exists, inspect `git remote -v` before changing it. Authenticate through GitHub CLI (`gh auth login`) or Git Credential Manager. Never put access tokens in source files.

## 2. Create Railway services

1. Create a Railway project and add a MySQL database service with persistent storage.
2. Add an application service connected to the GitHub repository. Keep the repository root as its root directory.
3. The checked-in `railway.json` selects the Dockerfile and database-aware health check.
4. Set application variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=${{MySQL.MYSQL_URL}}` (select the database service's private connection URL; service names may differ)
   - `JWT_SECRET`: at least 32 cryptographically random characters; generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - `APP_URL=https://YOUR_GENERATED_RAILWAY_DOMAIN` (exact origin, no path)
5. Generate an HTTPS domain for the app, set APP_URL to it, and redeploy if necessary. Railway supplies PORT; the application reads it.
6. Docker startup applies checked-in Prisma migrations before starting Express. The app runs as the unprivileged node user.
7. Configure deployment health check `/api/v1/health`; it executes a database query and returns 503 if the database is unavailable.

The Docker image retains Prisma CLI and tsx so migrations and an explicitly requested demo seed can run. This trades a larger image for a simple, reproducible deployment.

## 3. Seed the review database explicitly

Set `DEMO_SEED_ENABLED=true`, `ALLOW_PRODUCTION_DEMO_SEED=true`, and the four DEMO_ADMIN/VIEWER email/password variables. Execute `npm run db:seed` inside the deployed application container using Railway's service shell. A Railway CLI with project access can use `railway ssh` to enter the running service; run the command there so the private MySQL hostname resolves.

Do not run destructive tests in production. The seed uses upserts and skipDuplicates and never clears tables or resets passwords. Repeating with the same SEED_REFERENCE_DATE produces identical counts; advancing its anchor appends missing historical readings.

Disable the two seed opt-in variables afterward. Protect review credentials separately from JWT and database secrets.

## 4. Verify the deployment

- Visit the generated HTTPS URL and sign in.
- Refresh a nested URL such as `/plants/demo-plant-01?tab=assets`.
- Create a disposable plant and asset; reload and confirm persistence.
- Verify viewer writes are rejected, logout clears the session, and CSV downloads work.
- Check `/api/v1/health`, application logs, and the browser console.
- Verify the session cookie is HttpOnly, Secure, and SameSite=Lax.
- Restart the application and confirm MySQL records remain.
- Add the verified literal deployment and repository URLs to README.

## Local production smoke test

```bash
npm run build
npm run start
```

For same-origin HTTP testing locally, use NODE_ENV=development with the separate Vite dev server. Production mode deliberately uses Secure cookies and expects HTTPS. To verify static production routes locally without login, set NODE_ENV=production, PORT=3003 and APP_URL=http://127.0.0.1:3003 in a temporary shell environment, then start the server.

## Operational limits

This is a review-oriented monolith with hourly simulated data. It has no hardware controls, background ingest daemon, password reset, or real performance baseline. A production rollout needs backups, monitoring, credentials rotation, and telemetry integration appropriate to its actual environment.
