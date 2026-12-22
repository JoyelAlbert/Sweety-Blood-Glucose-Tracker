# Sweety walkthrough (2–3 minutes)

## Before recording

1. Start PostgreSQL and apply migrations with `npm run db:migrate`.
2. Set `SEED_EMAIL` and `SEED_PASSWORD` in the root `.env` or process environment, then run `npm run db:seed`.
3. Start the API and frontend in separate terminals.
4. Open the app at the Vite development URL and sign in with the demo credentials. Keep credentials out of the recording.

## Suggested narration and sequence

**0:00–0:20 — Sign in and dashboard**

“Sweety is a blood glucose tracker. I’ll sign in and show the dashboard for the current date.” Point to the date picker, daily highest, lowest, average, count, and readings.

**0:20–1:00 — Add a reading**

Open **Add reading**. Select a date, one of the four named time slots, and a whole-number glucose value from 40 to 600 mg/dL. Save and show the reading in history.

**1:00–1:35 — History and editing**

Open **History**, apply a date range, edit one reading, then show the delete confirmation without deleting the demo data.

**1:35–2:15 — Reports**

Open **Reports**, select a date, and explain the daily, month-to-date, and previous-month summary cards. Mention that empty periods show a zero count and no readings.

**2:15–2:30 — Sign out**

Sign out and show that the dashboard route returns to the login page.

## Screenshot checklist

- Dashboard with a populated daily summary.
- Add reading form showing all four time-slot choices.
- Reading history with date filters and at least one row.
- Reports showing the three summary sections.

Capture screenshots from the running application after seeding. Avoid including account credentials or environment configuration in the images.
