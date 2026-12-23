import 'dotenv/config'
import pg from 'pg'

const { Pool } = pg

export function createPool(connectionString = process.env.DATABASE_URL) {
  if (connectionString) return new Pool({ connectionString })
  const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env
  if (DB_HOST && DB_NAME && DB_USER && DB_PASSWORD) {
    return new Pool({ host: DB_HOST, port: Number(DB_PORT ?? 5432), database: DB_NAME, user: DB_USER, password: DB_PASSWORD })
  }
  throw new Error('DATABASE_URL or DB_HOST, DB_NAME, DB_USER, and DB_PASSWORD must be set before starting the API')
}

export const pool = createPool()
