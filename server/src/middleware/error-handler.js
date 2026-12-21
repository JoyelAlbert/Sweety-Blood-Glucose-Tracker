export function notFoundHandler(_request, response) {
  response.status(404).json({ error: { message: 'Route not found' } })
}

export function errorHandler(error, _request, response, next) {
  void next
  const status = Number.isInteger(error.status) ? error.status : 500
  const message = status >= 500 ? 'Internal server error' : error.message
  if (status >= 500) console.error('Unhandled request error', error)
  response.status(status).json({ error: { message } })
}
