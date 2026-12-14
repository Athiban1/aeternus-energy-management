# Project: Aeternus Energy – Solar Plant Management System

## 1. Role and objective

Act as a senior full-stack software engineer, UI/UX designer and deployment engineer.

Build a complete, production-oriented Solar Plant Monitoring and Asset Management web application for Aeternus Energy.

This is a technical hiring assessment. The application must be genuinely functional, aesthetically professional, properly integrated with a backend and MySQL database, and ready for GitHub submission and cloud deployment.

The objective is to demonstrate strong full-stack engineering fundamentals without unnecessary architectural complexity.

Before writing code:

- Inspect all screenshots and documents in the `/references` directory.
- Understand the reference layouts, navigation structure, plant information, asset cards, tabs and expected functionality.
- Create an implementation plan in `IMPLEMENTATION_PLAN.md`.
- Follow the reference screenshots as the primary source of UI and functional requirements.
- Improve visual quality while preserving the original information architecture.
- Then begin implementation. Do not stop after generating a plan.

## 2. Technology stack

Use the following stack:

Frontend:

- React.js with Vite
- TypeScript with strict mode
- Tailwind CSS
- shadcn/ui
- Lucide React icons
- React Router
- TanStack Query
- React Hook Form
- Zod validation
- Recharts
- Leaflet with OpenStreetMap

Backend:

- Node.js using a supported LTS release
- Express.js
- TypeScript
- RESTful APIs
- Prisma ORM
- MySQL
- JWT authentication
- bcrypt password hashing
- Helmet
- Express rate limiting
- Zod request validation

Development and deployment:

- npm
- Docker Compose for local MySQL
- Git and GitHub
- ESLint and Prettier
- Vitest and Supertest
- Railway deployment

Use stable, mutually compatible dependency versions and commit the package lockfiles.

Do not introduce Next.js, Redux, microservices, Kubernetes, Redis or unnecessary dependencies.

Use a modular monolithic architecture.

## 3. Project structure

Maintain a clean repository structure:

```text
aeternus-energy/
  client/
    src/
      components/
        ui/
        layout/
        charts/
        common/
      features/
        auth/
        dashboard/
        plants/
        assets/
        performance/
        maintenance/
        alerts/
        reports/
      hooks/
      lib/
      services/
      types/
      App.tsx
      main.tsx
    public/
    package.json

  server/
    src/
      config/
      routes/
      controllers/
      services/
      middleware/
      validators/
      utils/
      app.ts
      server.ts
    prisma/
      schema.prisma
      migrations/
      seed.ts
    tests/
    package.json

  references/
  docs/
  docker-compose.yml
  Dockerfile
  .env.example
  .gitignore
  README.md
  IMPLEMENTATION_PLAN.md
```

Use npm workspaces or simple root-level scripts to run the frontend and backend together.

Avoid overengineering the folder structure or creating unnecessary abstraction layers.

## 4. Design system and UI requirements

Create a premium enterprise SaaS interface suitable for an energy management company.

Use the reference images as the structural foundation.

Design direction:

- Light theme by default.
- Inter font.
- Indigo primary accent: `#6366F1`.
- Application background: `#F8FAFC`.
- White content surfaces.
- Primary text: `#0F172A`.
- Secondary text: `#64748B`.
- Borders: `#E2E8F0`.
- Green for operational and healthy statuses.
- Amber for maintenance and warnings.
- Red for critical faults and offline statuses.
- Consistent 8px spacing system.
- Border radius between 8px and 12px.
- Subtle shadows only where necessary.
- Compact, information-rich layouts.
- Clear typography hierarchy.
- Consistent icon sizing.
- Professional chart styling.

The UI should feel like a real industrial energy monitoring product, not a generic dashboard template.

Avoid:

- Excessive gradients.
- Glassmorphism.
- Oversized headings.
- Unnecessary welcome banners.
- Excessive whitespace.
- Random decorative colors.
- Emoji icons.
- Unnecessary animations.
- Generic AI-generated design patterns.

Create reusable components for:

- Sidebar
- Topbar
- Breadcrumbs
- Page headers
- Metric cards
- Status indicators
- Data tables
- Search inputs
- Filters
- Pagination
- Confirmation dialogs
- Empty states
- Loading skeletons
- Error states
- Form dialogs
- Chart containers
- Notification panels

Make the interface responsive for desktop, tablet and mobile.

Use actual equipment images or locally stored illustrations where appropriate. Do not depend on unstable third-party image URLs. Document asset sources and respect their licenses.

## 5. Application layout

Create a persistent application layout with a collapsible left sidebar and top navigation.

Sidebar navigation:

- Dashboard
- Performance
- Solar Plant List
- Energy Consumption
- Asset Management
- Sites & Projects
- Users & Roles
- Reports
- Alerts & Notifications
- Settings
- Support & Help

Top navigation:

- Breadcrumbs
- Current page context
- Notification bell with unread count
- User profile dropdown
- Logout action

Highlight the active navigation item.

Every displayed navigation item must lead to a functional page. Secondary pages can be lightweight, but must not contain dead buttons, fake functionality or unfinished placeholder screens.

## 6. Authentication

Implement a simple authentication system.

Features:

- Login page
- Email and password authentication
- Password hashing using bcrypt
- JWT-based authentication stored in an HttpOnly cookie
- Secure production cookie configuration
- Protected backend endpoints
- Protected frontend routes
- Logout
- Current user endpoint
- Role-based permissions enforced on the backend

Roles:

ADMIN:
- Create, update and delete plants and assets.
- Manage maintenance records.
- Manage alerts and users.

VIEWER:
- View plants, assets, dashboards and reports.
- Cannot perform administrative mutations.

Provide reviewer-friendly demo credentials through environment-configured seed data and document them separately from production secrets.

Do not implement registration, password reset emails, OAuth or SSO.

## 7. Main dashboard

Build an overview dashboard showing aggregated data fetched from the backend.

Key metrics:

- Total solar plants
- Total installed capacity in MWp
- Current power output in MW
- Energy generated today in MWh
- Operational plants
- Offline plants
- Assets under maintenance
- Active critical alerts

Visualizations:

- Daily power generation area chart
- Weekly energy generation bar chart
- Plant status distribution
- Plant-level generation comparison
- Recent alerts
- Recent maintenance activities

Include a time-range filter where applicable.

All metric calculations must use actual seeded or subsequently recorded database values.

Do not hardcode metric card values inside React components.

Clearly label simulated telemetry.

## 8. Solar Plant List

Implement the first reference screen as a complete plant management page.

Route: `/plants`

Display a table with:

- Plant name
- Location
- Installed capacity
- Current power output
- Status
- Last updated
- Actions

Features:

- Search by plant name or location
- Filter by plant status
- Sorting
- Server-side pagination
- View plant details
- Add new plant
- Edit plant
- Delete plant with confirmation
- Loading and empty states
- Error handling
- Success and error notifications

Plant statuses:

- Operational
- Maintenance
- Offline
- Under Construction

The Add New Plant action should open a professional validated form.

Fields:

- Plant name
- Plant code
- Description
- City or location
- Latitude
- Longitude
- Installed capacity in MWp
- Commissioning date
- Operational status

Validate required fields, coordinate ranges, unique plant codes and positive capacity values.

Persist all changes to MySQL.

## 9. Solar Plant Detail

Implement the second reference screen.

Route: `/plants/:plantId`

Display:

- Breadcrumb navigation
- Plant name
- Plant status
- Plant description
- Edit plant action
- Last updated timestamp

Create five functional tabs:

1. Overview
2. Performance
3. Assets
4. Maintenance Logs
5. Alerts

Use URL-based tab navigation so that refreshing the browser preserves the selected tab.

### Overview tab

Display:

- Plant ID and plant code
- Operational status
- Installed capacity
- Commissioned date
- Current power output
- Energy generated today
- Asset health summary
- Plant location using Leaflet
- Short power generation trend

Use actual geographic coordinates from the database.

Use a meaningful unavailable state if coordinates or telemetry are missing.

### Performance tab

Display:

- Current power output in MW
- Daily energy generation in MWh
- Expected versus actual generation
- Performance ratio, where sufficient inputs exist
- Irradiance in W/m²
- Module temperature in °C
- Generation trend
- Historical telemetry table

Provide Today, Last 7 Days and Last 30 Days filters.

Clearly distinguish instantaneous power from energy generated over time.

Calculate energy from sampled power readings using the reading intervals.

Do not invent performance ratio values. If required irradiance and reference data are unavailable, show N/A.

### Assets tab

Implement the asset cards shown in the third reference screen.

Provide grid and table view options.

Each asset card should display:

- Equipment image or illustration
- Asset name
- Asset type
- Operational status
- Serial number
- Location within the plant
- Installation date
- Last activity
- View Details action

Asset categories:

- Solar Panel
- Inverter
- Battery Storage
- Monitoring Device
- Transformer
- Energy Meter

Asset statuses:

- Operational
- Under Maintenance
- Faulty
- Offline

Features:

- Search assets
- Filter by asset type
- Filter by status
- Pagination
- Add asset
- Edit asset
- Delete asset
- View individual asset details

Each asset must belong to a solar plant through a database foreign key.

Asset details should include equipment specifications, status, maintenance history and activity information.

### Maintenance Logs tab

Implement a table displaying:

- Maintenance title
- Associated asset
- Maintenance type
- Assigned technician
- Scheduled date
- Completed date
- Status
- Notes

Maintenance types:

- Preventive
- Corrective
- Inspection

Maintenance statuses:

- Scheduled
- In Progress
- Completed
- Cancelled

Allow administrators to create, edit and complete maintenance records.

Allow filtering by status and maintenance type.

### Alerts tab

Display plant-specific alerts with:

- Alert title
- Associated asset
- Severity
- Description
- Timestamp
- Alert status

Severity levels:

- Info
- Warning
- Critical

Alert statuses:

- Open
- Acknowledged
- Resolved

Implement acknowledge and resolve actions with database persistence.

## 10. Global asset management

Route: `/assets`

Create a consolidated inventory of assets across all plants.

Provide:

- Grid view
- Table view
- Plant filter
- Asset type filter
- Status filter
- Search
- Pagination
- CRUD operations
- Asset details

Reuse the plant-level asset components instead of duplicating implementation.

## 11. Additional modules

Keep these modules simple, functional and connected to the existing database.

Performance:

- Portfolio-level energy generation trends.
- Plant comparison.
- Date range filtering.

Energy Consumption:

- Generation versus consumption chart.
- Total energy generated.
- Total energy consumed.
- Net energy balance.
- Clearly labelled simulated consumption readings.

Sites & Projects:

- Group plants by site or location.
- Display installed capacity and operational status.
- Link to the relevant plants.

Users & Roles:

- List existing users.
- Admin can create users and change roles.
- Never expose password hashes.
- Prevent deletion or demotion of the last administrator.

Reports:

- Filter reports by plant and date range.
- Export plant inventory as CSV.
- Export asset inventory as CSV.
- Export energy generation records as CSV.
- Export maintenance records as CSV.

Alerts & Notifications:

- List alerts across all plants.
- Filter by severity and status.
- Acknowledge and resolve alerts.
- Display unread alert counts in the topbar.

Settings:

- Update basic user profile.
- Save display preferences.

Support & Help:

- Explain application navigation.
- Provide an FAQ.
- Include application version and demo-data information.

Do not implement unrelated enterprise features.

## 12. Database design

Use a normalized MySQL relational database through Prisma.

Create the following entities.

User:
- id
- name
- email
- passwordHash
- role
- createdAt
- updatedAt

SolarPlant:
- id
- plantCode
- name
- description
- location
- latitude
- longitude
- capacityMWp
- commissionedDate
- status
- createdAt
- updatedAt

Asset:
- id
- plantId
- name
- serialNumber
- type
- status
- location
- installationDate
- manufacturer
- model
- specifications
- imageUrl
- lastActivity
- createdAt
- updatedAt

EnergyReading:
- id
- plantId
- timestamp
- powerMW
- irradiance
- moduleTemperature
- consumptionMW
- source

MaintenanceLog:
- id
- plantId
- assetId
- title
- description
- maintenanceType
- status
- technician
- scheduledDate
- completedDate
- createdAt
- updatedAt

Alert:
- id
- plantId
- assetId
- title
- description
- severity
- status
- acknowledgedAt
- resolvedAt
- createdAt

UserPreference:
- id
- userId
- preferredTheme
- preferredTimeRange
- updatedAt

Implement:

- Primary keys
- Foreign keys
- Unique email
- Unique plant code
- Unique serial number
- Unique plant and timestamp combination for energy readings
- Appropriate indexes
- Enum fields
- Referential integrity
- Database migrations

Use appropriate decimal precision for energy and capacity values.

Normalize Prisma decimal and date values before returning them through the API.

Use UTC timestamps internally.

Prevent accidental deletion of plants containing associated historical records. Return an understandable conflict error when deletion is restricted.

Ensure maintenance records and alerts cannot reference assets belonging to another plant.

## 13. Backend API requirements

Create REST APIs under `/api/v1`.

Authentication:

```text
POST   /auth/login
POST   /auth/logout
GET    /auth/me
```

Dashboard:

```text
GET    /dashboard/summary
GET    /dashboard/generation
GET    /dashboard/plant-status
GET    /dashboard/recent-activity
```

Solar plants:

```text
GET    /plants
POST   /plants
GET    /plants/:id
PATCH  /plants/:id
DELETE /plants/:id
GET    /plants/:id/overview
GET    /plants/:id/performance
GET    /plants/:id/assets
GET    /plants/:id/maintenance
GET    /plants/:id/alerts
```

Assets:

```text
GET    /assets
POST   /assets
GET    /assets/:id
PATCH  /assets/:id
DELETE /assets/:id
```

Maintenance:

```text
GET    /maintenance
POST   /maintenance
PATCH  /maintenance/:id
DELETE /maintenance/:id
```

Alerts:

```text
GET    /alerts
POST   /alerts
PATCH  /alerts/:id/acknowledge
PATCH  /alerts/:id/resolve
```

Telemetry:

```text
GET    /telemetry
POST   /telemetry
```

Users and preferences:

```text
GET    /users
POST   /users
PATCH  /users/:id
DELETE /users/:id
GET    /users/me/preferences
PATCH  /users/me/preferences
PATCH  /users/me/profile
```

Reports:

```text
GET    /reports/plants
GET    /reports/assets
GET    /reports/generation
GET    /reports/maintenance
```

Health:

```text
GET    /api/health
```

Implement pagination, search, filtering and sorting through query parameters.

Use consistent API response structures.

Successful response:

```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully"
}
```

Paginated response:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  }
}
```

Error response:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

Use appropriate HTTP status codes.

Implement centralized error handling, input validation, authentication middleware, authorization middleware and structured logging.

## 14. Frontend-backend integration

Create a centralized API client.

Use TanStack Query for:

- Fetching server data
- Caching
- Loading states
- Error handling
- Mutations
- Query invalidation
- Background refetching

Use React Hook Form and Zod for all create and edit forms.

Ensure:

- Creating a plant refreshes the plant list and dashboard.
- Updating plant status updates related views.
- Creating an asset refreshes the plant's asset inventory.
- Completing maintenance updates relevant counters.
- Acknowledging an alert updates the notification count.
- Search and filters request the correct backend data.
- Refreshing the browser does not lose persisted data.
- Direct URL navigation works in production.

Do not use browser local storage as a replacement for MySQL.

Do not create frontend-only mock CRUD operations.

## 15. Seed data

Generate realistic and internally consistent demo data.

Include:

- 12 solar plants
- Approximately 60–80 assets
- 30 days of historical energy readings
- 20 maintenance records
- 15 alerts
- One administrator
- One viewer

Include the reference plant:

Sunshine Ridge Array

Plant code: SPL-7890

Installed capacity: 50 MWp

Commissioning date: 2022-03-15

Include these assets:

- Solar Panel Array Alpha
- Inverter Unit B1
- Battery Storage C3
- Monitoring Unit D4
- Solar Panel Array Beta
- Transformer Substation T1

Use a mixture of operational, faulty, offline and maintenance statuses.

Generate believable solar generation profiles with:

- Zero or near-zero solar output at night.
- Gradual increase during mornings.
- Peak output around midday.
- Decline during evenings.
- Weather-related variation.
- Reduced output during faults and maintenance.

Use deterministic seeded randomness.

Ensure all dashboard totals agree with database records.

Use real city coordinates for illustrative plant locations and clearly identify all plants as demonstration data.

Make seed execution idempotent and prevent destructive reseeding of a deployed database.

## 16. Simulated telemetry

This is an optional enhancement after core requirements are complete.

Create a simple Node.js simulation script that can submit energy readings through the telemetry API.

Use realistic power, irradiance, temperature and consumption values.

Store readings in MySQL.

Configure dashboard queries to refresh periodically while monitoring pages are active.

Generate basic alerts from configurable demonstration thresholds, with duplicate-alert suppression.

Clearly indicate that the telemetry source is simulated.

Use authenticated ingestion.

Do not claim that physical solar plants, MQTT devices or industrial equipment are connected.

Do not implement hardware control.

## 17. Security

Implement:

- Password hashing
- HttpOnly authentication cookies
- Secure cookie settings in production
- Same-origin deployment
- Appropriate CSRF protection for mutation requests
- Backend role verification
- Input validation
- Helmet security headers
- Login rate limiting
- Environment variable validation
- Safe database queries through Prisma
- Centralized error handling

Never expose:

- Database credentials
- Password hashes
- JWT secrets
- Stack traces in production

Include `.env.example`.

Ensure `.env`, database dumps and sensitive files are excluded from Git.

Do not hardcode secrets.

## 18. Testing

Implement automated tests covering:

- Successful and unsuccessful authentication
- Unauthenticated API access
- Viewer role restrictions
- Plant creation and validation
- Plant search and pagination
- Asset creation and plant relationships
- Maintenance record updates
- Alert acknowledgement and resolution
- Dashboard metric calculations
- CSV export

Use Vitest and Supertest.

Use a separate test database.

Never execute destructive tests against the production database.

Run TypeScript type checking, linting, automated tests and production builds.

If browser automation is available, use Playwright to validate:

- Login
- Plant listing
- Plant creation
- Plant details navigation
- Asset creation and filtering
- Maintenance status updates
- Alert acknowledgement
- Responsive layouts

Capture screenshots for README documentation after confirming that the screens work.

Fix discovered errors instead of merely documenting them.

## 19. Local development

Provide Docker Compose configuration for a local MySQL instance.

Provide documented commands for:

```text
npm install
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
npm run start
```

Ensure these commands are implemented and work as documented.

Use a Vite development proxy for backend API requests.

Use environment variables for port configuration, database connection and authentication secrets.

## 20. Production deployment

Use Railway as the recommended deployment platform.

Prefer a single deployed application service and a separate MySQL database service.

Build the React frontend and serve the production frontend through Express.

Ensure:

- Express serves static frontend build files.
- React Router routes work when refreshed.
- API routes are not intercepted by the SPA fallback.
- Frontend uses relative API URLs.
- The application listens on Railway's assigned PORT.
- Database configuration uses Railway environment variables.
- Production database migrations run before application startup.
- The database uses persistent storage.
- Health checks verify database connectivity.
- Demo data can be seeded explicitly.
- HTTPS works.
- Authentication cookies work in production.

Create a production-ready multi-stage Dockerfile if needed.

Provide exact deployment instructions in `docs/DEPLOYMENT.md`.

Do not fabricate a deployment URL or claim deployment succeeded unless it has actually been verified.

## 21. GitHub and documentation

Prepare a clean GitHub-ready repository.

Suggested repository name:

`aeternus-energy-management`

Create a professional README containing:

- Project overview
- Live deployment URL
- Application screenshots
- Technology stack
- Architecture diagram
- Database ER diagram
- Feature list
- Local setup instructions
- Environment variables
- API documentation
- Demo login instructions
- Testing instructions
- Deployment instructions
- Known limitations

Create a Postman collection covering the main APIs.

Use descriptive Git commits during implementation.

Do not claim that code has been pushed to GitHub unless the remote push has actually succeeded.

If GitHub or Railway authentication is required, provide the exact remaining commands or steps.

## 22. Implementation order

Phase 1 – Foundation:
- Inspect references.
- Scaffold frontend and backend.
- Configure MySQL and Prisma.
- Implement database schema and seed data.
- Configure application layout and design system.

Phase 2 – Core functionality:
- Authentication.
- Solar plant list.
- Plant CRUD.
- Plant detail overview.
- Asset management.
- Asset CRUD.

Phase 3 – Monitoring:
- Dashboard.
- Performance charts.
- Maintenance logs.
- Alerts.
- Historical energy readings.

Phase 4 – Supporting modules:
- Energy consumption.
- Reports.
- Users and roles.
- Sites and projects.
- Settings and help.

Phase 5 – Quality assurance:
- UI refinement.
- Responsive layouts.
- Security review.
- Automated tests.
- End-to-end workflow verification.

Phase 6 – Deployment:
- Production build.
- Docker configuration.
- Railway deployment configuration.
- README and API documentation.
- GitHub preparation.
- Deployment verification.

Prioritize working end-to-end functionality over optional enhancements.

## 23. Acceptance criteria

The project is complete only when:

- The reference screens are faithfully implemented with improved professional styling.
- Users can log in.
- Solar plants can be created, viewed, edited and deleted where permitted.
- Assets can be managed and persist in MySQL.
- Search, filters and pagination work.
- All five plant detail tabs work.
- Maintenance logs can be managed.
- Alerts can be acknowledged and resolved.
- Charts use database-backed readings.
- Reports download valid CSV files.
- Role restrictions are enforced by the backend.
- All navigation items are functional.
- There are no broken buttons or fake actions.
- There are no critical browser console errors.
- Production builds succeed.
- Automated tests pass.
- The application is deployable.
- Documentation is complete.

## 24. Final instructions

Write clean, understandable code that a developer with 1–3 years of experience can explain during a technical interview.

Do not overengineer.

Do not create a static frontend prototype.

Do not substitute local storage or in-memory arrays for database persistence.

Do not silently ignore errors.

Inspect existing files before modifying them.

Maintain `IMPLEMENTATION_PLAN.md` with completed and pending tasks.

After implementation, provide a concise summary containing:

- Completed functionality
- Architecture decisions
- Database tables
- Test results
- Local setup commands
- GitHub repository status
- Deployment status
- Remaining limitations

Begin by inspecting the supplied reference files, then proceed with implementation.