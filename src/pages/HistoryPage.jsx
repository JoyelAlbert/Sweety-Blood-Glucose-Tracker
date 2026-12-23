import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { request, todayString } from '../lib/api.js'
import { ReadingList } from '../components/ReadingList.jsx'

export function HistoryPage() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [result, setResult] = useState(null)
  const [deletingId, setDeletingId] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 10
  const filterKey = `${from}|${to}|${page}`

  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    params.set('page', String(page))
    params.set('pageSize', String(pageSize))
    request(`/api/readings${params.size ? `?${params}` : ''}`)
      .then((payload) => { if (active) setResult({ filterKey, readings: payload.readings, pagination: payload.pagination, error: '' }) })
      .catch((requestError) => { if (active) setResult({ filterKey, readings: [], pagination: null, error: requestError.message }) })
    return () => { active = false }
  }, [from, to, page, filterKey])

  const currentResult = result?.filterKey === filterKey ? result : null
  const readings = currentResult?.readings ?? []
  const loading = !currentResult
  const error = currentResult?.error ?? ''

  async function handleDelete(reading) {
    if (!window.confirm(`Delete the ${reading.glucoseMgDl} mg/dL reading from ${reading.readingDate}?`)) return
    setDeletingId(reading.id)
    try {
      await request(`/api/readings/${reading.id}`, { method: 'DELETE' })
      setResult((current) => current ? { ...current, readings: current.readings.filter((item) => item.id !== reading.id) } : current)
    } catch (requestError) {
      setResult((current) => current ? { ...current, error: requestError.message } : current)
    } finally {
      setDeletingId('')
    }
  }

  return (
    <main className="page-content">
      <div className="page-heading"><div><p className="eyebrow">YOUR RECORDS</p><h1>Reading history</h1><p className="muted">Browse and manage your glucose readings.</p></div><Link className="primary-link" to="/readings/new">+ Add reading</Link></div>
      <section className="panel filters-panel"><label>From<input type="date" max={todayString()} value={from} onChange={(event) => { setPage(1); setFrom(event.target.value) }} /></label><label>To<input type="date" max={todayString()} value={to} onChange={(event) => { setPage(1); setTo(event.target.value) }} /></label><button type="button" className="quiet-button" onClick={() => { setPage(1); setFrom(''); setTo('') }}>Clear dates</button></section>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="panel">{loading ? <p className="loading" role="status">Loading readings…</p> : <><ReadingList readings={readings} onDelete={handleDelete} deletingId={deletingId} />{currentResult.pagination?.totalPages > 1 && <div className="pagination"><button className="quiet-button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {currentResult.pagination.totalPages} · {currentResult.pagination.total} readings</span><button className="quiet-button" disabled={page >= currentResult.pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div>}</>}</section>
    </main>
  )
}
