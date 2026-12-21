import 'dotenv/config'
import pg from 'pg'

const { Pool } = pg

export function createPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('DATABASE_URL must be set before starting the API')
  return new Pool({ connectionString })
}

export const pool = createPool()
