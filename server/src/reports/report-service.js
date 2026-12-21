import { getReportDateRange } from './report-date-ranges.js'
import { getReport as queryReport } from './report-repository.js'

export async function getReport(userId, type, selectedDate) {
  const range = getReportDateRange(type, selectedDate)
  const summary = await queryReport(userId, range.startDate, range.endDateExclusive, type === 'daily')
  return { selectedDate, range, ...summary }
}
