

export function Metric({ label, value, suffix }) {
  return <article className="metric-card"><p>{label}</p><strong>{value === null || value === undefined ? '—' : value}</strong>{suffix && <span>{suffix}</span>}</article>
}
