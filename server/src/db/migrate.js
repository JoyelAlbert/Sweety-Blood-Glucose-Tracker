import 'dotenv/config'
import { readdir, readFile } from 'node:fs/promises'
import pg from 'pg'

const { Client } = pg
const migrationsDirectory = new URL('../../migrations/', import.meta.url)
const connectionString = process.env.DATABASE_URL
const clientOptions = connectionString ? { connectionString } : {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
}
if (!connectionString && !(clientOptions.host && clientOptions.database && clientOptions.user && clientOptions.password)) {
  throw new Error('Set DATABASE_URL or DB_HOST, DB_NAME, DB_USER, and DB_PASSWORD before running migrations')
}

const client = new Client(clientOptions)
try {
  await client.connect()
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration_name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `)

  const migrationNames = (await readdir(migrationsDirectory))
    .filter((name) => /^\d{3}_[a-z0-9_]+\.sql$/.test(name))
    .sort()

  for (const migrationName of migrationNames) {
    const existing = await client.query(
      'SELECT 1 FROM schema_migrations WHERE migration_name = $1',
      [migrationName],
    )
    if (existing.rowCount > 0) continue

    const sql = await readFile(new URL(`../../migrations/${migrationName}`, import.meta.url), 'utf8')
    await client.query('BEGIN')
    try {
      await client.query(sql)
      await client.query('INSERT INTO schema_migrations (migration_name) VALUES ($1)', [migrationName])
      await client.query('COMMIT')
      console.info(`Applied migration ${migrationName}`)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    }
  }
} finally {
  await client.end()
}
