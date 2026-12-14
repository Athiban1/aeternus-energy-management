# Railway deployment handoff

The application uses one Railway Node service and one Railway MySQL service. GitHub and Railway connections remain with the owner; no live URL has been claimed. The Node service uses Railpack, with no custom container configuration.

## 1. Push the repository

Create an empty GitHub repository named `aeternus-energy-management`, then run from this directory:

```bash
git remote add origin https://github.com/YOUR_ACCOUNT/aeternus-energy-management.git
git push -u origin main
```

If a remote exists, inspect `git remote -v` before changing it. Authenticate through Git Credential Manager or GitHub CLI. Never store access tokens in source files.

## 2. Create Railway services

1. Create a Railway project and add a MySQL database service.
2. Add an application service connected to the GitHub repository, using the repository root as its root directory.
3. The checked-in `railway.json` selects Railpack, runs `npm run build`, runs `npm run db:migrate` before deployment, starts with `npm start`, and checks `/api/v1/health`. Railpack installs the npm workspace dependencies. Prisma CLI and tsx are production dependencies because migration and optional demo seeding run after the build.
4. Set application variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=${{MySQL.MYSQL_URL}}` (use the actual MySQL service name)
   - `JWT_SECRET`: at least 32 random characters; generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - `APP_URL=https://YOUR_GENERATED_RAILWAY_DOMAIN` (exact origin, no path)
5. Generate an HTTPS domain for the app, set `APP_URL` to it, and redeploy. Railway supplies `PORT`; the application reads it. The first deployment may fail until the database variables are set.
6. Confirm the migration pre-deploy step succeeds and `/api/v1/health` responds successfully. The endpoint queries MySQL and returns 503 if the database is unavailable.

## 3. Seed the review database explicitly

Set `DEMO_SEED_ENABLED=true`, `ALLOW_PRODUCTION_DEMO_SEED=true`, and the four DEMO_ADMIN/VIEWER email/password variables. Run `railway ssh -s YOUR_APP_SERVICE -- npm run db:seed` from a CLI linked to the project. The command runs inside the app service, where the private MySQL connection resolves.

The seed uses upserts and skipDuplicates; it does not clear tables or reset passwords. Repeating with the same SEED_REFERENCE_DATE produces identical counts. Remove the two seed opt-in variables after seeding. Keep review credentials separate from JWT and database secrets.

## 4. Verify the deployment

- Visit the generated HTTPS URL and sign in.
- Refresh a nested URL such as `/plants/demo-plant-01?tab=assets`.
- Create a disposable plant and asset; reload and confirm persistence.
- Verify viewer writes are rejected, logout clears the session, and CSV downloads work.
- Check `/api/v1/health`, app logs, and the browser console.
- Verify the session cookie is HttpOnly, Secure, and SameSite=Lax.
- Restart the app and confirm MySQL records remain.
- Add the verified repository and deployment URLs to README.

## Local production smoke test

```bash
npm run build
npm run start
```

Production login requires HTTPS for Secure cookies. Use `npm run dev` for local HTTP review. To verify compiled static routes without logging in, temporarily set NODE_ENV=production, PORT=3003, and APP_URL=http://127.0.0.1:3003 before starting the server.

## Operational limits

This review application has simulated hourly data. It has no hardware controls, background ingest, or password reset. A production rollout needs backups, monitoring, credential rotation, and real telemetry integration.
