import jwt from 'jsonwebtoken'

const cookieName = 'sweety_token'

export function requireAuth(request, response, next) {
  const token = request.cookies?.[cookieName]
  if (!token) {
    return response.status(401).json({ error: { message: 'Authentication required' } })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return response.status(401).json({ error: { message: 'Authentication required' } })
    }
    request.user = { id: payload.sub }
    return next()
  } catch {
    return response.status(401).json({ error: { message: 'Authentication required' } })
  }
}

export { cookieName }
