# Sweety

Sweety is a blood glucose tracking application built with React, Express, and PostgreSQL.

## Architecture

- `src/` contains the React frontend and protected client routes.
- `server/src/` contains the Express API, authentication and reading routes, report services, repositories, middleware, and PostgreSQL pool.
- `server/migrations/` contains ordered PostgreSQL SQL migrations.
- The Vite development server proxies `/api` requests to the API on port 3001.
- Authentication uses bcrypt password hashes and a signed JWT stored in an HttpOnly cookie.

## Requirements and local setup

- Node.js 20.19+ or 22.12+
- PostgreSQL 13+

1. Install dependencies with `npm install`.
2. Create a PostgreSQL database for Sweety.
3. Set `DATABASE_URL` in the root `.env` file or process environment to its connection string.
4. Set `JWT_SECRET` in the root `.env` file or process environment to a private random value of at least 32 bytes.
5. Optionally set `PORT` (defaults to `3001`) and `FRONTEND_ORIGIN` (defaults to `http://localhost:5173`).
6. Apply migrations with `npm run db:migrate`.
7. Start the API with `npm run server:dev`.
8. In another terminal, start the frontend with `npm run dev`.

The API and migration runner load variables from the root `.env` file. Do not commit credentials or JWT secrets.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` — authentication.
- `POST /api/readings`, `GET /api/readings`, `GET /api/readings/:readingId`, `PUT /api/readings/:readingId`, `DELETE /api/readings/:readingId` — authenticated reading management.
- `GET /api/reports/daily?date=YYYY-MM-DD` — selected day summary and readings.
- `GET /api/reports/month-to-date?date=YYYY-MM-DD` — first day of selected month through selected date.
- `GET /api/reports/previous-month?date=YYYY-MM-DD` — full calendar month before the selected date's month.

Report responses include highest, lowest, average rounded to one decimal, total count, and date boundaries. Empty reports return null high/low/average, a zero count, and an empty readings array. All report SQL is parameterized and scoped to the authenticated user.

## Verification

- `npm test` runs the PostgreSQL-backed API integration suite and frontend interaction tests. The database connection variables must be set and the migrations applied first.
- `npm run lint` checks JavaScript and JSX.
- `npm run build` creates the production frontend bundle.
- `npm audit` checks installed dependencies for known vulnerabilities.

## Commands

- `npm run dev` — start the Vite frontend.
- `npm run server:dev` — start the API with Node watch mode.
- `npm run db:migrate` — apply pending SQL migrations.
