import { app } from './app.js'
import { pool } from './db/pool.js'

const port = Number(process.env.PORT ?? 3001)
const jwtSecret = process.env.JWT_SECRET
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port number')
}
if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 bytes')
}

const server = app.listen(port, () => console.info(`Sweety API listening on port ${port}`))

function shutdown(signal) {
  console.info(`Received ${signal}; closing the API`)
  server.close(async (error) => {
    await pool.end()
    if (error) {
      console.error('Failed to close the HTTP server cleanly', error)
      process.exitCode = 1
    }
  })
}

process.once('SIGINT', () => shutdown('SIGINT'))
process.once('SIGTERM', () => shutdown('SIGTERM'))
