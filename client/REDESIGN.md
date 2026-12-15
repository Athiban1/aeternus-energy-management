# Premium UI redesign implementation plan

**Goal:** Apply the supplied premium monitoring design across the existing frontend without changing integration behavior.
**Baseline:** dfe1126957ed1ebe88619158c5412406dfb8b65e
**Branch:** feature/premium-ui-redesign
**Architecture:** Keep routes, queries, mutations, validation and authorization intact. Refine presentation through shared CSS tokens, existing components and page layouts. No new dependencies or backend/configuration changes.
**Stack:** React 19, TypeScript, Tailwind 4, Recharts, Leaflet, Radix Dialog.

## Implementation checklist
- [x] Inspect clean baseline, remotes and supplied design brief; create feature branch.
- [ ] Foundation: update client/src/styles.css and components/common/index.tsx with neutral tokens, legible type, subtle status dots, consistent controls, responsive tables, dialog and loading treatment.
- [ ] Shell: update components/layout/Layout.tsx, preserve navigation/query/logout behavior; compact collapsible sidebar, mobile drawer, accessible controls and restrained profile area.
- [ ] Login: simplify features/auth/Auth.tsx presentation only, retaining form validation/session behavior.
- [ ] Monitoring: redesign features/dashboard/Dashboard.tsx as a 12-column asymmetric grid; refine components/charts/Charts.tsx with accurate data, consistent units and initial-only reduced-motion-aware transitions.
- [ ] Inventory: refine features/plants, features/assets and existing map/equipment presentation, preserve every action and URL tab.
- [ ] Operations/support: apply consistent layouts to performance, consumption, maintenance, alerts, sites, users, reports, settings and help. Retain essential disclosure and unavailable metrics.
- [ ] Verify: frontend typecheck, lint, production build and non-destructive existing tests; inspect browser screenshots at all requested viewport widths. Test mutation presentation only with browser-isolated API responses if no disposable DB is available; report that limitation.
- [ ] Audit all changes against baseline: only client files, no dependency changes, server/config diff empty.
- [ ] Inspect deployment triggers, commit coherent changes, push feature branch only if safe, verify remote SHA.

## Validation commands
npm run typecheck -w client
npx eslint client/src
npm run build -w client
npm test

git diff --name-only dfe1126957ed1ebe88619158c5412406dfb8b65e
git diff dfe1126957ed1ebe88619158c5412406dfb8b65e -- server/

Use existing API data for rendered checks. Never migrate, seed or mutate the production database. Store screenshots and verification scripts inside client/; do not modify root testing/deployment configuration.
