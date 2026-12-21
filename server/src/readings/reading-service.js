import { pool } from '../db/pool.js'
import * as repository from './reading-repository.js'

class ReadingError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function withUserTransaction(userId, operation) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [userId])
    const result = await operation(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    if (error.code === '23505') throw new ReadingError(409, 'A reading already exists for this date and time slot')
    throw error
  } finally {
    client.release()
  }
}

async function ensureNotFuture(client, readingDate) {
  const result = await client.query('SELECT $1::date > CURRENT_DATE AS is_future', [readingDate])
  if (result.rows[0].is_future) throw new ReadingError(400, 'Future reading dates are not allowed')
}

async function ensureDailyLimit(client, userId, readingDate, excludeId = null) {
  const result = await client.query(
    `SELECT count(*)::integer AS total
     FROM glucose_readings
     WHERE user_id = $1 AND reading_date = $2::date
       AND ($3::uuid IS NULL OR id <> $3::uuid)`,
    [userId, readingDate, excludeId],
  )
  if (result.rows[0].total >= 4) throw new ReadingError(409, 'A maximum of four readings is allowed per day')
}

export async function listReadings(userId, filters) {
  return repository.findMany(pool, userId, filters)
}

export async function getReading(userId, readingId) {
  return repository.findById(pool, userId, readingId)
}

export async function createReading(userId, reading) {
  return withUserTransaction(userId, async (client) => {
    await ensureNotFuture(client, reading.readingDate)
    await ensureDailyLimit(client, userId, reading.readingDate)
    return repository.insert(client, userId, reading)
  })
}

export async function updateReading(userId, readingId, reading) {
  return withUserTransaction(userId, async (client) => {
    const current = await client.query(
      'SELECT id FROM glucose_readings WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [readingId, userId],
    )
    if (current.rowCount === 0) return null
    await ensureNotFuture(client, reading.readingDate)
    await ensureDailyLimit(client, userId, reading.readingDate, readingId)
    return repository.update(client, userId, readingId, reading)
  })
}

export async function deleteReading(userId, readingId) {
  return withUserTransaction(userId, (client) => repository.remove(client, userId, readingId))
}

export { ReadingError }
