import bcrypt from 'bcrypt'
import { pool } from './pool.js'

const emailInput = process.env.SEED_EMAIL
const password = process.env.SEED_PASSWORD
const doctorEmailInput = process.env.SEED_DOCTOR_EMAIL
const doctorPassword = process.env.SEED_DOCTOR_PASSWORD

if (typeof emailInput !== 'string' || typeof password !== 'string') {
  throw new Error('SEED_EMAIL and SEED_PASSWORD must be set before seeding')
}

const email = emailInput.trim().toLowerCase()
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
  throw new Error('SEED_EMAIL must be a valid email address')
}
if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
  throw new Error('SEED_PASSWORD must be 8â€“72 UTF-8 bytes')
}

const slots = [
  'Morning â€“ Fasting (before breakfast)',
  'After breakfast â€“ After eating',
  'After lunch â€“ After eating',
  'After dinner â€“ After eating',
]
const dailyValues = [
  [108, 142, 126, 119],
  [101, 137, 131, 115],
  [112, 149, 123, 121],
]

async function provisionDoctor(client) {
  if (!doctorEmailInput && !doctorPassword) return
  if (typeof doctorEmailInput !== 'string' || typeof doctorPassword !== 'string') {
    throw new Error('SEED_DOCTOR_EMAIL and SEED_DOCTOR_PASSWORD must both be set')
  }
  const doctorEmail = doctorEmailInput.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(doctorEmail) || doctorEmail.length > 254) {
    throw new Error('SEED_DOCTOR_EMAIL must be a valid email address')
  }
  if (doctorPassword.length < 8 || Buffer.byteLength(doctorPassword, 'utf8') > 72) {
    throw new Error('SEED_DOCTOR_PASSWORD must be 8â€“72 UTF-8 bytes')
  }
  const passwordHash = await bcrypt.hash(doctorPassword, 12)
  await client.query(
    `INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'doctor')
     ON CONFLICT ((lower(email))) DO UPDATE SET role = 'doctor'`,
    [doctorEmail, passwordHash],
  )
}



function dateDaysAgo(daysAgo) {
  const date = new Date()
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date.toISOString().slice(0, 10)
}

const client = await pool.connect()
try {
  await client.query('BEGIN')
  let user = await client.query(
    'SELECT id FROM users WHERE lower(email) = $1 LIMIT 1',
    [email],
  )
  let userId = user.rows[0]?.id
  if (!userId) {
    const passwordHash = await bcrypt.hash(password, 12)
    const created = await client.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [email, passwordHash],
    )
    userId = created.rows[0].id
  }

  for (let dayIndex = 0; dayIndex < dailyValues.length; dayIndex++) {
    const readingDate = dateDaysAgo(dayIndex + 1)
    for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
      await client.query(
        `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_mg_dl)
         VALUES ($1, $2::date, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
        [userId, readingDate, slots[slotIndex], dailyValues[dayIndex][slotIndex]],
      )
    }
  }
  await provisionDoctor(client)
  await client.query('COMMIT')
  console.info('Demo account and sample readings are ready.')
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  client.release()
  await pool.end()
}
