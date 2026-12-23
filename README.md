# Sweety — Blood Glucose Tracker

Sweety is a full-stack blood glucose tracker built with React, Express, and PostgreSQL. Patients manage glucose readings; doctors can review records only after an accepted appointment request.

## Architecture

- `src/App.jsx` — React route declarations and session check; `src/main.jsx` mounts the app inside `BrowserRouter`.
- `src/auth/` — sign-in and registration page.
- `src/components/` — shared app layout, reading list, and metric display.
- `src/lib/api.js` — shared API request helper, date helper, and supported reading slots.
- `src/pages/` — dashboard, reading form/history, reports, doctor search/care, and doctor workspace pages.
- `src/` — global and component styling plus frontend tests.
- `server/src/routes/` — authentication, reading, reporting, and care APIs.
- `server/src/readings/` and `server/src/reports/` — validation, business rules, and data access.
- `server/src/db/` — PostgreSQL pool, migration runner, and demo seed script.
- `server/migrations/` — ordered PostgreSQL schema migrations.
- `compose.yaml` builds/starts PostgreSQL, API, and Nginx frontend services.

## Database schema

`users` stores UUID, full name, unique case-insensitive email, bcrypt `password_hash`, role (`patient` or `doctor`), and timestamps. Existing users receive a temporary display name in migration 006 and the `patient` role in migration 003. Signup captures name, email, role, and password. Login captures email, role, and password; the selected role must match the account. Both roles are active immediately after signup. Doctor signup is self-selected and is not independently verified by this app. Migration 005 activates any older pending doctor accounts. `glucose_readings` belongs to a user and stores date, one of four time slots, integer mg/dL value, and timestamps. Constraints enforce 40–600 mg/dL and one reading per user/date/slot. Per-user advisory transaction locks enforce the four-readings-per-day limit.

`appointment_requests` stores patient, doctor, status, and timestamps. `doctor_patient_links` records accepted relationships. Doctor reading access requires a matching link; doctors cannot add, change, delete, or use patient report endpoints. Public registration always creates patients.

## Requirements and local setup

- Node.js 22.12+ and PostgreSQL 13+.
- Root `.env` is loaded by the API and DB scripts. Never commit its credentials.

Copy `.env.example` to `.env`, then set `DATABASE_URL`, `JWT_SECRET` (at least 32 bytes), and optionally `PORT` (default 3001), `FRONTEND_ORIGIN` (default `http://localhost:5173`). Then:

```powershell
npm install
npm run db:migrate
npm run server:dev
```

In another terminal run `npm run dev`.

## Demo seed

Set `SEED_EMAIL` and `SEED_PASSWORD` and run `npm run db:seed`. This creates a patient and idempotently seeds readings for the previous three days. To provision a doctor account, also set both `SEED_DOCTOR_EMAIL` and `SEED_DOCTOR_PASSWORD`. Doctor role is never available from public registration. Seed credentials are not printed.

## Supported time slots

1. Morning – Fasting (before breakfast)
2. After breakfast – After eating
3. After lunch – After eating
4. After dinner – After eating

## API reference

### Authentication

- `POST /api/auth/register` — JSON `{ "email": "...", "password": "...", "role": "patient" | "doctor" }`; selected role is active immediately.
- `POST /api/auth/login` — JSON `{ "email": "...", "password": "...", "role": "patient" | "doctor" }`; selected role must match the account.
- `POST /api/auth/logout` — clears HttpOnly cookie (204).
- `GET /api/auth/me` — returns user ID, email, and role.
- `DELETE /api/auth/me` — requires the current password, then deletes the account, readings, and appointment relationships.

### Readings (patients only)

- `POST /api/readings` — JSON `{ "readingDate": "YYYY-MM-DD", "timeSlot": "...", "glucoseMgDl": 120 }`.
- `GET /api/readings?date=YYYY-MM-DD&page=1&pageSize=20` — date-filtered paginated list.
- `GET /api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&pageSize=20` — inclusive date range, optional bounds.
- `GET /api/readings/:readingId`, `PUT /api/readings/:readingId`, `DELETE /api/readings/:readingId` — patient-owned CRUD.

List responses return `{ readings, pagination: { page, pageSize, total, totalPages } }`. Page size is 1–100. Reading validation requires a whole-number value from 40 to 600 mg/dL, valid non-future date, supported slot, no duplicate slot, and maximum four readings per day.

### Reports (patients only)

- `GET /api/reports/daily?date=YYYY-MM-DD` — selected date and details.
- `GET /api/reports/month-to-date?date=YYYY-MM-DD` — first of month through selected date.
- `GET /api/reports/previous-month?date=YYYY-MM-DD` — preceding full calendar month.

Reports include high, low, average to one decimal, count, and date boundaries. SQL is parameterized and scoped to the patient.

### Doctor and patient access

- `GET /api/care/doctors` — patient doctor directory; search is performed in the UI.
- `POST /api/care/appointments/:doctorId` — patient sends a request.
- `GET /api/care/appointments` — patient sees request status.
- `GET /api/care/doctor/appointments` — doctor sees requests sent to them.
- `PATCH /api/care/doctor/appointments/:requestId` — doctor accepts/rejects a pending request.
- `GET /api/care/doctor/patients` — accepted patients.
- `GET /api/care/doctor/patients/:patientId/readings?page=1&pageSize=20` — paginated readings, only for linked patients.

## Docker Compose

Set `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `JWT_SECRET` in `.env` (the example file lists the variable names), then:

```powershell
docker compose up --build
```

The web UI is at `http://localhost:8080` (override with `APP_PORT`). API startup waits for PostgreSQL health and applies migrations. The named `postgres-data` volume persists DB data. `docker compose down` keeps it; `docker compose down -v` deletes it.

## Tests and quality checks

```powershell
npm test
npm run lint
npm run build
npm audit
```

`npm test` runs the PostgreSQL-backed API integration suite and frontend interaction tests. Set `DATABASE_URL`/`JWT_SECRET` and apply migrations first. Integration tests create and clean up temporary records.

For a phase-by-phase assessment explanation and a file-by-file architecture guide, see [docs/assessment-guide.md](docs/assessment-guide.md).

See [docs/demo-walkthrough.md](docs/demo-walkthrough.md) for the 2–3 minute demo outline and screenshot checklist.
