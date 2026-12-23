import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import { pool } from './db/pool.js'
import { errorHandler, notFoundHandler } from './middleware/error-handler.js'
import authRoutes from './routes/auth.js'
import readingRoutes from './routes/readings.js'
import reportRoutes from './routes/reports.js'
import careRoutes from './routes/care.js'

export const app = express()
const allowedOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

app.use(cors({ origin: allowedOrigin, credentials: true }))
app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())

app.use('/api/auth', authRoutes)
app.use('/api/readings', readingRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/care', careRoutes)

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
