export function isValidReportDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

function formatDate(date) {
  return date.toISOString().slice(0, 10)
}

function dateFromParts(year, monthIndex, day = 1) {
  return new Date(Date.UTC(year, monthIndex, day))
}

export function getReportDateRange(type, selectedDate) {
  const selected = new Date(`${selectedDate}T00:00:00.000Z`)
  const year = selected.getUTCFullYear()
  const month = selected.getUTCMonth()
  const nextDay = new Date(selected.valueOf() + 24 * 60 * 60 * 1000)

  if (type === 'daily') {
    return { startDate: selectedDate, endDateExclusive: formatDate(nextDay) }
  }
  if (type === 'month-to-date') {
    return {
      startDate: formatDate(dateFromParts(year, month)),
      endDateExclusive: formatDate(nextDay),
    }
  }
  if (type === 'previous-month') {
    return {
      startDate: formatDate(dateFromParts(year, month - 1)),
      endDateExclusive: formatDate(dateFromParts(year, month)),
    }
  }
  throw new Error('Unknown report type')
}
