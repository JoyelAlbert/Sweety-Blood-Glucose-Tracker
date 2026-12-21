import { pool } from '../db/pool.js'

export async function getReport(userId, startDate, endDateExclusive, includeReadings = false) {
  const detailsProjection = includeReadings
    ? `COALESCE(
         json_agg(
           json_build_object(
             'id', id,
             'readingDate', reading_date::text,
             'timeSlot', time_slot,
             'glucoseMgDl', glucose_mg_dl,
             'createdAt', created_at,
             'updatedAt', updated_at
           ) ORDER BY reading_date ASC,
             CASE time_slot
               WHEN 'Morning – Fasting (before breakfast)' THEN 1
               WHEN 'After breakfast – After eating' THEN 2
               WHEN 'After lunch – After eating' THEN 3
               WHEN 'After dinner – After eating' THEN 4
             END ASC
         ) FILTER (WHERE id IS NOT NULL),
         '[]'::json
       ) AS readings`
    : `'[]'::json AS readings`

  const result = await pool.query(
    `WITH scoped_readings AS (
       SELECT id, reading_date, time_slot, glucose_mg_dl, created_at, updated_at
       FROM glucose_readings
       WHERE user_id = $1
         AND reading_date >= $2::date
         AND reading_date < $3::date
     )
     SELECT
       max(glucose_mg_dl)::integer AS highest,
       min(glucose_mg_dl)::integer AS lowest,
       round(avg(glucose_mg_dl)::numeric, 1)::double precision AS average,
       count(*)::integer AS "totalCount",
       ${detailsProjection}
     FROM scoped_readings`,
    [userId, startDate, endDateExclusive],
  )
  return result.rows[0]
}
