# Reviewer demo access

These are demonstration credentials configured through seed environment variables, not production secrets.

| Role          | Local email          | Local password   |
| ------------- | -------------------- | ---------------- |
| Administrator | admin@aeternus.demo  | ReviewSolar2026! |
| Viewer        | viewer@aeternus.demo | ViewSolar2026!   |

The current local workspace was seeded with these accounts. For another environment, set the four DEMO_* variables before explicitly running `npm run db:seed`. Existing account passwords are never overwritten by reseeding.

Review flow:

1. Sign in and inspect the database-backed dashboard.
2. Open Solar Plant List and search for Sunshine Ridge Array.
3. Explore Overview, Performance, Assets, Maintenance logs, and Alerts.
4. Add a new plant, then add equipment to it. Refresh to verify persistence.
5. Schedule and complete maintenance; acknowledge and resolve an alert.
6. Export a CSV report and update display preferences.
7. Sign out and repeat with the viewer account; editing controls are absent and write APIs reject access.

All plants and telemetry are simulated. Physical devices are not connected. Keep public demo accounts separate from any real operational data.
