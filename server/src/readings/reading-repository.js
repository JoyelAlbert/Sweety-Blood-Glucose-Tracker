const readingColumns = `
  id,
  user_id AS "userId",
  reading_date AS "readingDate",
  time_slot AS "timeSlot",
  glucose_mg_dl AS "glucoseMgDl",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`

export async function findById(client, userId, readingId) {
  const result = await client.query(
    `SELECT ${readingColumns} FROM glucose_readings WHERE id = $1 AND user_id = $2`,
    [readingId, userId],
  )
  return result.rows[0] ?? null
}

export async function findMany(client, userId, filters) {
  const values = [userId]
  const conditions = ['user_id = $1']
  if (filters.date) {
    values.push(filters.date)
    conditions.push(`reading_date = $${values.length}::date`)
  }
  if (filters.from) {
    values.push(filters.from)
    conditions.push(`reading_date >= $${values.length}::date`)
  }
  if (filters.to) {
    values.push(filters.to)
    conditions.push(`reading_date <= $${values.length}::date`)
  }
  const countResult = await client.query(
    `SELECT count(*)::integer AS total FROM glucose_readings WHERE ${conditions.join(' AND ')}`,
    values,
  )
  const total = countResult.rows[0].total
  const page = filters.page ?? 1
  const pageSize = filters.pageSize ?? 20
  const pagedValues = [...values, pageSize, (page - 1) * pageSize]
  const result = await client.query(
    `SELECT ${readingColumns}
     FROM glucose_readings
     WHERE ${conditions.join(' AND ')}
     ORDER BY reading_date ASC,
       CASE time_slot
         WHEN 'Morning – Fasting (before breakfast)' THEN 1
         WHEN 'After breakfast – After eating' THEN 2
         WHEN 'After lunch – After eating' THEN 3
         WHEN 'After dinner – After eating' THEN 4
       END ASC
     LIMIT $${pagedValues.length - 1} OFFSET $${pagedValues.length}`,
    pagedValues,
  )
  return { readings: result.rows, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } }
}

export async function insert(client, userId, reading) {
  const result = await client.query(
    `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_mg_dl)
     VALUES ($1, $2::date, $3, $4) RETURNING ${readingColumns}`,
    [userId, reading.readingDate, reading.timeSlot, reading.glucoseMgDl],
  )
  return result.rows[0]
}

export async function update(client, userId, readingId, reading) {
  const result = await client.query(
    `UPDATE glucose_readings
     SET reading_date = $3::date, time_slot = $4, glucose_mg_dl = $5, updated_at = now()
     WHERE id = $1 AND user_id = $2 RETURNING ${readingColumns}`,
    [readingId, userId, reading.readingDate, reading.timeSlot, reading.glucoseMgDl],
  )
  return result.rows[0] ?? null
}

export async function remove(client, userId, readingId) {
  const result = await client.query(
    'DELETE FROM glucose_readings WHERE id = $1 AND user_id = $2 RETURNING id',
    [readingId, userId],
  )
  return result.rowCount > 0
}
