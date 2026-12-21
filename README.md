# Sweety

Sweety is a blood glucose tracking application. Phase 1 establishes the React/Vite frontend, Express API, PostgreSQL connection, and initial database schema.

## Architecture

- `src/` contains the React frontend.
- `server/src/` contains the Express application, database pool, and shared error middleware.
- `server/migrations/` contains ordered PostgreSQL SQL migrations.
- The Vite development server proxies `/api` requests to the API on port 3001.

The initial schema contains `users` and `glucose_readings`. A reading belongs to a user and stores a calendar date, glucose value in mg/dL, and time slot. Allowed slot names remain undefined until the product requirements define them.

## Requirements

- Node.js 20.19+ or 22.12+
- PostgreSQL 13+

## Local setup

1. Install dependencies with `npm install`.
2. Create a PostgreSQL database for Sweety.
3. Set `DATABASE_URL` in the process environment to the connection string for that database. Do not commit credentials.
4. Optionally set `PORT` (defaults to `3001`) and `FRONTEND_ORIGIN` (defaults to `http://localhost:5173`).
5. Apply migrations with `npm run db:migrate`.
6. Start the API with `npm run server:dev`.
7. In another terminal, start the frontend with `npm run dev`.

The frontend calls `GET /api/health`; the endpoint responds successfully only while the API can query PostgreSQL.

## Commands

- `npm run dev` — start the Vite frontend.
- `npm run server:dev` — start the API with Node watch mode.
- `npm run db:migrate` — apply pending SQL migrations.
- `npm run lint` — run ESLint.
- `npm run build` — build the frontend for production.
