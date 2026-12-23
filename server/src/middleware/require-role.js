import { pool } from '../db/pool.js'

export function requireRole(...roles) {
  return async (request, response, next) => {
    try {
      const result = await pool.query('SELECT role FROM users WHERE id = $1', [request.user.id])
      const role = result.rows[0]?.role
      if (!roles.includes(role)) return response.status(403).json({ error: { message: 'You do not have permission to perform this action' } })
      request.user.role = role
      return next()
    } catch (error) { return next(error) }
  }
}
