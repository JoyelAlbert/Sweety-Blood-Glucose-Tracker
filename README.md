# Sweety

Sweety is a blood glucose tracking application built with React, Express, and PostgreSQL.

## Architecture

- `src/` contains the React frontend and protected client routes.
- `server/src/` contains the Express API, authentication routes, middleware, and PostgreSQL pool.
- `server/migrations/` contains ordered PostgreSQL SQL migrations.
- The Vite development server proxies `/api` requests to the API on port 3001.
- Authentication uses bcrypt password hashes and a signed JWT stored in an HttpOnly cookie.

The initial schema contains `users` and `glucose_readings`. Reading time-slot names remain undefined until the product requirements define them.

## Requirements

- Node.js 20.19+ or 22.12+
- PostgreSQL 13+

## Local setup

1. Install dependencies with `npm install`.
2. Create a PostgreSQL database for Sweety.
3. Set `DATABASE_URL` in the process environment to the connection string for that database.
4. Set `JWT_SECRET` in the process environment to a private random value of at least 32 bytes.
5. Optionally set `PORT` (defaults to `3001`) and `FRONTEND_ORIGIN` (defaults to `http://localhost:5173`).
6. Apply migrations with `npm run db:migrate`.
7. Start the API with `npm run server:dev`.
8. In another terminal, start the frontend with `npm run dev`.

Do not commit credentials or JWT secrets. The API provides registration (`POST /api/auth/register`), login (`POST /api/auth/login`), logout (`POST /api/auth/logout`), and current-user (`GET /api/auth/me`) endpoints. The current-user endpoint requires a valid authentication cookie.

## Commands

- `npm run dev` — start the Vite frontend.
- `npm run server:dev` — start the API with Node watch mode.
- `npm run db:migrate` — apply pending SQL migrations.
- `npm run lint` — run ESLint.
- `npm run build` — build the frontend for production.
