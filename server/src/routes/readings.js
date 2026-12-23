import { Router } from 'express'
import { requireAuth } from '../middleware/require-auth.js'
import { requireRole } from '../middleware/require-role.js'
import * as service from '../readings/reading-service.js'
import { validateDateFilter, validateReadingInput } from '../readings/reading-validation.js'

const router = Router()
router.use(requireAuth)
router.use(requireRole('patient'))

function validateId(readingId) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(readingId)
}

router.post('/', async (request, response, next) => {
  const validation = validateReadingInput(request.body)
  if (validation.error) return response.status(400).json({ error: { message: validation.error } })
  try {
    const reading = await service.createReading(request.user.id, validation.value)
    return response.status(201).json({ reading })
  } catch (error) {
    return next(error)
  }
})

router.get('/', async (request, response, next) => {
  const { date, from, to } = request.query
  const page = request.query.page === undefined ? 1 : Number(request.query.page)
  const pageSize = request.query.pageSize === undefined ? 20 : Number(request.query.pageSize)
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    return response.status(400).json({ error: { message: 'page must be positive and pageSize must be between 1 and 100' } })
  }
  if (date !== undefined && (!validateDateFilter(date) || from !== undefined || to !== undefined)) {
    return response.status(400).json({ error: { message: 'Use a valid date filter or a from/to date range' } })
  }
  if ((from !== undefined && !validateDateFilter(from)) || (to !== undefined && !validateDateFilter(to))) {
    return response.status(400).json({ error: { message: 'Date filters must use YYYY-MM-DD format' } })
  }
  if (from && to && from > to) {
    return response.status(400).json({ error: { message: 'The from date must not be after the to date' } })
  }
  try {
    const result = await service.listReadings(request.user.id, { date, from, to, page, pageSize })
    return response.json(result)
  } catch (error) {
    return next(error)
  }
})

router.get('/:readingId', async (request, response, next) => {
  if (!validateId(request.params.readingId)) {
    return response.status(400).json({ error: { message: 'Reading ID is invalid' } })
  }
  try {
    const reading = await service.getReading(request.user.id, request.params.readingId)
    if (!reading) return response.status(404).json({ error: { message: 'Reading not found' } })
    return response.json({ reading })
  } catch (error) {
    return next(error)
  }
})

router.put('/:readingId', async (request, response, next) => {
  if (!validateId(request.params.readingId)) {
    return response.status(400).json({ error: { message: 'Reading ID is invalid' } })
  }
  const validation = validateReadingInput(request.body)
  if (validation.error) return response.status(400).json({ error: { message: validation.error } })
  try {
    const reading = await service.updateReading(request.user.id, request.params.readingId, validation.value)
    if (!reading) return response.status(404).json({ error: { message: 'Reading not found' } })
    return response.json({ reading })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:readingId', async (request, response, next) => {
  if (!validateId(request.params.readingId)) {
    return response.status(400).json({ error: { message: 'Reading ID is invalid' } })
  }
  try {
    const deleted = await service.deleteReading(request.user.id, request.params.readingId)
    if (!deleted) return response.status(404).json({ error: { message: 'Reading not found' } })
    return response.status(204).end()
  } catch (error) {
    return next(error)
  }
})

export default router
