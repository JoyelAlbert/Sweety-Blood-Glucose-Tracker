# Sweety — Blood Glucose Tracker

Sweety is a full-stack blood glucose tracker built with React, Express, and PostgreSQL. Users can register, log in, manage readings, and review daily and monthly summaries.

## Architecture

- `src/` — React UI, client-side routes, forms, history, and report views.
- `server/src/routes/` — authentication, reading, and report HTTP endpoints.
- `server/src/readings/` and `server/src/reports/` — validation, business rules, and data access.
- `server/src/db/` — PostgreSQL pool, migration runner, and demo seed script.
- `server/migrations/` — ordered PostgreSQL schema migrations.
- Vite proxies `/api` requests to the Express API during local development.
- Passwords are bcrypt hashes. JWTs are signed and sent in an HttpOnly cookie.

## Database schema

### `users`

- `id` — UUID primary key.
- `email` — required; a unique index on `lower(email)` prevents case-insensitive duplicates.
- `password_hash` — required bcrypt hash; never returned by the API.
- `created_at`, `updated_at` — timestamps.

### `glucose_readings`

- `id` — UUID primary key.
- `user_id` — required foreign key to `users.id`.
- `reading_date` — required PostgreSQL date.
- `time_slot` — one of the four named slots below.
- `glucose_mg_dl` — integer constrained to 40–600 mg/dL.
- `created_at`, `updated_at` — timestamps.
- Unique `(user_id, reading_date, time_slot)` and an index on `(user_id, reading_date)`.

A transaction-scoped advisory lock serializes reading writes per user, enforcing the maximum of four readings per day under concurrent requests.

## Requirements

- Node.js 22.12+ (the project uses Vite 8 and Vitest 4).
- PostgreSQL 13+.

## PostgreSQL setup

Create a database named `sweety` using pgAdmin or `psql`:

```powershell
psql -U postgres -c "CREATE DATABASE Sweety-Blood-Glucose;"
```

Set these variables in the root `.env` file or in the process environment. Do not commit the file or share its values:

- `DATABASE_URL` — PostgreSQL connection string, for example `postgresql://USER:PASSWORD@localhost:5432/Sweety-Blood-Glucose`.
- `JWT_SECRET` — private random value at least 32 bytes long.
- `PORT` — optional; defaults to `3001`.
- `FRONTEND_ORIGIN` — optional; defaults to `http://localhost:5173`.
- `SEED_EMAIL` — required only when running the demo seed script.
- `SEED_PASSWORD` — required only when running the demo seed script; 8–72 UTF-8 bytes.

The API and migration/seed scripts load the root `.env` using dotenv. `.env` files are ignored by Git.

## Install and run

```powershell
npm install
npm run db:migrate
npm run server:dev
```

In a second terminal:

```powershell
npm run dev
```

Open the local URL printed by Vite. For a non-watch API start, use `npm run server:start`.

## Demo seed

Set `SEED_EMAIL` and `SEED_PASSWORD`, then run:

```powershell
npm run db:seed
```

The script creates the demo user if it does not exist and inserts sample readings for the previous three calendar days across all four time slots. It uses a transaction and skips readings already present for the same user/date/slot, so rerunning it does not duplicate sample rows. The script does not print the credentials.

## Supported time slots

1. Morning – Fasting (before breakfast)
2. After breakfast – After eating
3. After lunch – After eating
4. After dinner – After eating

## API reference

All reading and report endpoints require the authentication cookie.

### Authentication

- `POST /api/auth/register` — JSON body: `{ "email": "...", "password": "..." }`; creates an account and signs in.
- `POST /api/auth/login` — same body; returns a generic 401 for invalid credentials.
- `POST /api/auth/logout` — clears the auth cookie; returns 204.
- `GET /api/auth/me` — returns the signed-in user.

### Readings

- `POST /api/readings` — JSON body: `{ "readingDate": "YYYY-MM-DD", "timeSlot": "...", "glucoseMgDl": 120 }`; returns 201 with `{ reading }`.
- `GET /api/readings?date=YYYY-MM-DD` — readings for one date.
- `GET /api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD` — inclusive date range; either bound can be omitted.
- `GET /api/readings/:readingId` — one reading owned by the signed-in user.
- `PUT /api/readings/:readingId` — same JSON body as create; replaces the reading fields.
- `DELETE /api/readings/:readingId` — deletes an owned reading; returns 204.

Validation requires a whole-number value from 40 to 600, a valid non-future date, one supported time slot, at most four readings per date, and no duplicate user/date/slot.

### Reports

Every report requires a `date=YYYY-MM-DD` query parameter and returns `{ report }` with highest, lowest, average rounded to one decimal, count, and date boundaries.

- `GET /api/reports/daily?date=...` — selected date plus its individual readings.
- `GET /api/reports/month-to-date?date=...` — first of the selected month up to and including the selected date.
- `GET /api/reports/previous-month?date=...` — the complete calendar month before the selected date’s month.

Queries use inclusive start and exclusive end boundaries. Empty reports return null highest/lowest/average, count `0`, and an empty readings list where details are included. All report queries are scoped to the authenticated user and use SQL parameters.

## Tests and quality checks

```powershell
npm test
npm run lint
npm run build
npm audit
```

`npm test` runs the PostgreSQL-backed API integration suite and the frontend interaction tests. Set `DATABASE_URL` and `JWT_SECRET`, and run migrations before testing. Integration tests create temporary accounts and readings and clean them up afterward.

## Walkthrough and screenshots

See [docs/demo-walkthrough.md](docs/demo-walkthrough.md) for a 2–3 minute narration outline and screenshot checklist. Capture the listed screens from a seeded, running app. Keep credentials and environment settings out of screenshots.

## Known limitations

- Reading trend charts and pagination are not included.
- Time slots are fixed to the four values listed above.
- Demo seed credentials must be supplied by the operator through environment variables.
