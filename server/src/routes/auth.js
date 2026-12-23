import { randomUUID } from 'node:crypto'
import bcrypt from 'bcrypt'
import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { pool } from '../db/pool.js'
import { cookieName, requireAuth } from '../middleware/require-auth.js'

const router = Router()
const tokenLifetimeSeconds = 60 * 60
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
}

function validateCredentials(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    return 'Email and password are required'
  }
  const normalizedEmail = email.trim().toLowerCase()
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return 'Enter a valid email address'
  }
  const passwordBytes = Buffer.byteLength(password, 'utf8')
  if (password.length < 8 || passwordBytes > 72) {
    return 'Password must be at least 8 characters and no more than 72 UTF-8 bytes'
  }
  return null
}

function safeUser(row) {
  return { id: row.id, email: row.email, role: row.role }
}

function setAuthCookie(response, userId) {
  const secret = process.env.JWT_SECRET
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 bytes')
  }
  const token = jwt.sign({}, secret, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: tokenLifetimeSeconds,
    jwtid: randomUUID(),
  })
  response.cookie(cookieName, token, { ...cookieOptions, maxAge: tokenLifetimeSeconds * 1000 })
}

router.post('/register', async (request, response, next) => {
  const { email, password, role = 'patient' } = request.body ?? {}
  if (!['patient', 'doctor'].includes(role)) {
    return response.status(400).json({ error: { message: 'Role must be patient or doctor' } })
  }
  const validationError = validateCredentials(email, password)
  if (validationError) return response.status(400).json({ error: { message: validationError } })

  try {
    const normalizedEmail = email.trim().toLowerCase()
    const passwordHash = await bcrypt.hash(password, 12)
    const assignedRole = role === 'doctor' ? 'doctor_pending' : 'patient'
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, email, role',
      [normalizedEmail, passwordHash, assignedRole],
    )
    const user = safeUser(result.rows[0])
    setAuthCookie(response, user.id)
    return response.status(201).json({ user })
  } catch (error) {
    if (error.code === '23505') {
      return response.status(409).json({ error: { message: 'An account with this email already exists' } })
    }
    return next(error)
  }
})

router.post('/login', async (request, response, next) => {
  const { email, password, role } = request.body ?? {}
  if (role !== undefined && !['patient', 'doctor'].includes(role)) {
    return response.status(400).json({ error: { message: 'Role must be patient or doctor' } })
  }
  const validationError = validateCredentials(email, password)
  if (validationError) return response.status(400).json({ error: { message: validationError } })

  try {
    const normalizedEmail = email.trim().toLowerCase()
    const result = await pool.query(
      'SELECT id, email, password_hash, role FROM users WHERE lower(email) = $1 LIMIT 1',
      [normalizedEmail],
    )
    const userRow = result.rows[0]
    const passwordMatches = userRow ? await bcrypt.compare(password, userRow.password_hash) : false
    if (!passwordMatches) {
      return response.status(401).json({ error: { message: 'Email or password is incorrect' } })
    }
    const pendingDoctorLogin = userRow.role === 'doctor_pending' && role === 'doctor'
    if (role && userRow.role !== role && !pendingDoctorLogin) {
      return response.status(403).json({ error: { message: `This account is registered as ${userRow.role}` } })
    }
    setAuthCookie(response, userRow.id)
    return response.json({ user: safeUser(userRow) })
  } catch (error) {
    return next(error)
  }
})

router.post('/logout', (_request, response) => {
  response.clearCookie(cookieName, cookieOptions)
  response.status(204).end()
})

router.get('/me', requireAuth, async (request, response, next) => {
  try {
    const result = await pool.query('SELECT id, email, role FROM users WHERE id = $1', [request.user.id])
    if (result.rowCount === 0) {
      response.clearCookie(cookieName, cookieOptions)
      return response.status(401).json({ error: { message: 'Authentication required' } })
    }
    return response.json({ user: safeUser(result.rows[0]) })
  } catch (error) {
    return next(error)
  }
})

export default router
