# Sweety

Sweety is a blood glucose tracking application built with React, Express, and PostgreSQL.

## Architecture

- `src/` contains the React frontend and protected client routes.
- `server/src/` contains the Express API, authentication and reading routes, services, repositories, middleware, and PostgreSQL pool.
- `server/migrations/` contains ordered PostgreSQL SQL migrations.
- The Vite development server proxies `/api` requests to the API on port 3001.
- Authentication uses bcrypt password hashes and a signed JWT stored in an HttpOnly cookie.

The schema contains `users` and `glucose_readings`. Each reading belongs to a user and stores a date, a whole-number glucose value in mg/dL, and a time slot.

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

Do not commit credentials or JWT secrets.

## API overview

- `POST /api/auth/register` — create an account.
- `POST /api/auth/login` — log in.
- `POST /api/auth/logout` — clear the authentication cookie.
- `GET /api/auth/me` — return the signed-in user.
- `POST /api/readings` — add a reading.
- `GET /api/readings` — list readings, optionally filtered by `date` or inclusive `from`/`to` dates.
- `GET /api/readings/:readingId` — view one reading.
- `PUT /api/readings/:readingId` — update a reading.
- `DELETE /api/readings/:readingId` — delete a reading.

Reading operations require authentication. The API validates whole-number glucose values from 40 to 600 mg/dL, rejects future dates, limits each user to four readings per day, and relies on database constraints for the four supported time slots and one reading per user/date/time slot:

- Morning – Fasting (before breakfast)
- After breakfast – After eating
- After lunch – After eating
- After dinner – After eating

## Commands

- `npm run dev` — start the Vite frontend.
- `npm run server:dev` — start the API with Node watch mode.
- `npm run db:migrate` — apply pending SQL migrations.
- `npm run lint` — run ESLint.
- `npm run build` — build the frontend for production.
