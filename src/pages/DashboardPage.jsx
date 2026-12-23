import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { request, todayString } from '../lib/api.js'
import { Metric } from '../components/Metric.jsx'
import { ReadingList } from '../components/ReadingList.jsx'

export function DashboardPage() {
  const [date, setDate] = useState(todayString)
  const [reportResult, setReportResult] = useState(null)

  useEffect(() => {
    let active = true
    request(`/api/reports/daily?date=${encodeURIComponent(date)}`)
      .then(({ report }) => { if (active) setReportResult({ date, report, error: '' }) })
      .catch((error) => { if (active) setReportResult({ date, report: null, error: error.message }) })
    return () => { active = false }
  }, [date])

  const currentResult = reportResult?.date === date ? reportResult : null
  const loading = !currentResult
  const report = currentResult?.report
  const error = currentResult?.error ?? ''

  return (
    <main className="page-content">
      <div className="page-heading"><div><p className="eyebrow">YOUR HEALTH, AT A GLANCE</p><h1>Dashboard</h1><p className="muted">Review your readings and daily summary.</p></div><Link className="primary-link" to="/readings/new">+ Add reading</Link></div>
      <section className="panel date-panel"><label htmlFor="dashboard-date">Selected date</label><input id="dashboard-date" type="date" max={todayString()} value={date} onChange={(event) => setDate(event.target.value)} /></section>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p className="loading" role="status">Loading daily report…</p> : report && <>
        <section className="metric-grid" aria-label="Daily reading summary">
          <Metric label="Highest" value={report.highest} />
          <Metric label="Lowest" value={report.lowest} />
          <Metric label="Average" value={report.average} />
          <Metric label="Readings" value={report.totalCount} suffix="total" />
        </section>
        <section className="panel"><div className="section-heading"><div><h2>Readings for {date}</h2><p className="muted">Values are shown in mg/dL.</p></div><Link to="/history">View history</Link></div><ReadingList readings={report.readings} showActions={false} /></section>
      </>}
    </main>
  )
}
