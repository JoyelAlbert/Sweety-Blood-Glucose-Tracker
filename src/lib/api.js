export const timeSlots = [
  'Morning – Fasting (before breakfast)',
  'After breakfast – After eating',
  'After lunch – After eating',
  'After dinner – After eating',
]

export function todayString() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'same-origin',
  })
  let payload = null
  if (response.status !== 204) {
    try { payload = await response.json() } catch { payload = null }
  }
  if (!response.ok) throw new Error(payload?.error?.message ?? 'Request failed. Please try again.')
  return payload
}
