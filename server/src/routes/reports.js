import { Router } from 'express'
import { requireAuth } from '../middleware/require-auth.js'
import { requireRole } from '../middleware/require-role.js'
import { isValidReportDate } from '../reports/report-date-ranges.js'
import { getReport } from '../reports/report-service.js'

const router = Router()
router.use(requireAuth)
router.use(requireRole('patient'))

function reportRoute(type) {
  return async (request, response, next) => {
    const { date } = request.query
    if (!isValidReportDate(date)) {
      return response.status(400).json({ error: { message: 'A valid date query parameter in YYYY-MM-DD format is required' } })
    }
    try {
      const report = await getReport(request.user.id, type, date)
      return response.json({ report })
    } catch (error) {
      return next(error)
    }
  }
}

router.get('/daily', reportRoute('daily'))
router.get('/month-to-date', reportRoute('month-to-date'))
router.get('/previous-month', reportRoute('previous-month'))

export default router
