import { useEffect, useState } from 'react'
import { request, todayString } from '../lib/api.js'
import { ReportCard } from './ReportCard.jsx'

export function ReportsPage() {
  const [date, setDate] = useState(todayString)
  const [reportResult, setReportResult] = useState(null)
  useEffect(() => {
    let active = true
    async function loadReports() {
      try {
      const types = ['daily', 'month-to-date', 'previous-month']
      const results = await Promise.all(types.map(async (type) => {
        const { report } = await request(`/api/reports/${type}?date=${encodeURIComponent(date)}`)
        return [type, report]
      }))
        if (active) setReportResult({ date, reports: Object.fromEntries(results), error: '' })
      } catch (error) {
        if (active) setReportResult({ date, reports: {}, error: error.message })
      }
    }
    loadReports()
    return () => { active = false }
  }, [date])
  const currentResult = reportResult?.date === date ? reportResult : null
  const reports = currentResult?.reports ?? {}
  const loading = !currentResult
  const error = currentResult?.error ?? ''

  return (
    <main className="page-content">
      <div className="page-heading"><div><p className="eyebrow">TRENDS AND TOTALS</p><h1>Reports</h1><p className="muted">Compare your daily and monthly glucose summaries.</p></div></div>
      <section className="panel date-panel"><label htmlFor="report-date">Report date</label><input id="report-date" type="date" max={todayString()} value={date} onChange={(event) => setDate(event.target.value)} /></section>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p className="loading" role="status">Loading reports…</p> : <div className="report-grid">{[
        ['daily', 'Daily report'], ['month-to-date', 'Month to date'], ['previous-month', 'Previous month'],
      ].map(([key, title]) => <ReportCard key={key} title={title} report={reports[key]} showReadings={key === 'daily'} />)}</div>}
    </main>
  )
}
