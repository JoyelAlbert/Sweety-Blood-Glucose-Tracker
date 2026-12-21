import cors from 'cors'
import express from 'express'
import { pool } from './db/pool.js'
import { errorHandler, notFoundHandler } from './middleware/error-handler.js'

export const app = express()
const allowedOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

app.use(cors({ origin: allowedOrigin }))
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', async (_request, response, next) => {
  try {
    await pool.query('SELECT 1')
    response.json({ status: 'ok', database: 'connected' })
  } catch (error) {
    next(error)
  }
})

app.use(notFoundHandler)
app.use(errorHandler)
