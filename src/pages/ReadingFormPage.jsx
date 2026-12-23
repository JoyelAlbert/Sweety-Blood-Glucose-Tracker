import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { request, timeSlots, todayString } from '../lib/api.js'

export function ReadingFormPage() {
  const { readingId } = useParams()
  const navigate = useNavigate()
  const editing = Boolean(readingId)
  const [readingDate, setReadingDate] = useState(todayString)
  const [timeSlot, setTimeSlot] = useState(timeSlots[0])
  const [glucoseMgDl, setGlucoseMgDl] = useState('')
  const [loading, setLoading] = useState(editing)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!editing) return
    let active = true
    request(`/api/readings/${readingId}`)
      .then(({ reading }) => {
        if (!active) return
        setReadingDate(reading.readingDate)
        setTimeSlot(reading.timeSlot)
        setGlucoseMgDl(String(reading.glucoseMgDl))
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [editing, readingId])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const numericValue = Number(glucoseMgDl)
    if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
      setError('Enter a whole number from 40 to 600 mg/dL.')
      return
    }
    setSubmitting(true)
    try {
      await request(editing ? `/api/readings/${readingId}` : '/api/readings', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ readingDate, timeSlot, glucoseMgDl: numericValue }),
      })
      navigate('/history', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <main className="page-content"><p className="loading" role="status">Loading reading…</p></main>
  return (
    <main className="page-content narrow-content">
      <div className="page-heading"><div><p className="eyebrow">READING MANAGEMENT</p><h1>{editing ? 'Edit reading' : 'Add a reading'}</h1><p className="muted">Record your glucose value and when you took it.</p></div></div>
      <section className="panel form-panel">
        <form className="reading-form" onSubmit={handleSubmit}>
          <label htmlFor="reading-date">Date</label>
          <input id="reading-date" type="date" required max={todayString()} value={readingDate} onChange={(event) => setReadingDate(event.target.value)} />
          <label htmlFor="time-slot">Time slot</label>
          <select id="time-slot" required value={timeSlot} onChange={(event) => setTimeSlot(event.target.value)}>{timeSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}</select>
          <label htmlFor="glucose-value">Glucose value (mg/dL)</label>
          <input id="glucose-value" type="text" inputMode="numeric" autoComplete="off" maxLength="3" required value={glucoseMgDl} onChange={(event) => setGlucoseMgDl(event.target.value)} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions"><Link className="quiet-button button-link" to="/history">Cancel</Link><button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Saving…' : editing ? 'Save changes' : 'Save reading'}</button></div>
        </form>
      </section>
    </main>
  )
}
