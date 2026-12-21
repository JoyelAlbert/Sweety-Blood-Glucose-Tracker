import { readingTimeSlots } from './reading-time-slots.js'

export function validateReadingInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'A reading object is required' }
  }

  const { glucoseMgDl, readingDate, timeSlot } = input
  if (!Number.isInteger(glucoseMgDl) || glucoseMgDl < 40 || glucoseMgDl > 600) {
    return { error: 'Glucose value must be a whole number between 40 and 600 mg/dL' }
  }
  if (typeof readingDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(readingDate)) {
    return { error: 'Reading date must use YYYY-MM-DD format' }
  }
  const parsedDate = new Date(`${readingDate}T00:00:00.000Z`)
  if (Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== readingDate) {
    return { error: 'Reading date is invalid' }
  }
  if (typeof timeSlot !== 'string' || !readingTimeSlots.includes(timeSlot)) {
    return { error: `Time slot must be one of: ${readingTimeSlots.join(', ')}` }
  }
  return { value: { glucoseMgDl, readingDate, timeSlot } }
}

export function validateDateFilter(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsedDate = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsedDate.valueOf()) && parsedDate.toISOString().slice(0, 10) === value
}
