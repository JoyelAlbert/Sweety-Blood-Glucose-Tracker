import { Metric } from '../components/Metric.jsx'
import { ReadingList } from '../components/ReadingList.jsx'

export function ReportCard({ title, report, showReadings }) {
  if (!report) return null
  return (
    <section className="panel report-card">
      <p className="eyebrow">{report.range.startDate} to {report.range.endDateExclusive} (end exclusive)</p>
      <h2>{title}</h2>
      <div className="compact-metrics"><Metric label="Highest" value={report.highest} /><Metric label="Lowest" value={report.lowest} /><Metric label="Average" value={report.average} /><Metric label="Count" value={report.totalCount} /></div>
      {showReadings && <div className="report-details"><h3>Readings</h3><ReadingList readings={report.readings} showActions={false} /></div>}
    </section>
  )
}
