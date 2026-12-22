import { useEffect, useState } from 'react'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import './App.css'

const timeSlots = [
  'Morning – Fasting (before breakfast)',
  'After breakfast – After eating',
  'After lunch – After eating',
  'After dinner – After eating',
]

function todayString() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

async function request(path, options = {}) {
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

function AuthPage({ mode, onAuthenticated }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isRegistering = mode === 'register'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (isRegistering && password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setSubmitting(true)
    try {
      const { user } = await request(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      onAuthenticated(user)
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">SWEETY · BLOOD GLUCOSE TRACKER</p>
        <h1 id="auth-title">{isRegistering ? 'Create your account' : 'Welcome back'}</h1>
        <p className="intro">Keep your glucose readings organized in one place.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength="254" value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete={isRegistering ? 'new-password' : 'current-password'} required minLength="8" maxLength="72" value={password} onChange={(event) => setPassword(event.target.value)} />
          {isRegistering && (
            <>
              <label htmlFor="confirm-password">Confirm password</label>
              <input id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" required minLength="8" maxLength="72" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
            </>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegistering ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="switch-auth">
          {isRegistering ? 'Already have an account?' : 'New to Sweety?'}{' '}
          <Link to={isRegistering ? '/login' : '/register'}>{isRegistering ? 'Log in' : 'Create an account'}</Link>
        </p>
      </section>
    </main>
  )
}

function ReadingList({ readings, onDelete, deletingId, showActions = true }) {
  if (readings.length === 0) {
    return <div className="empty-state"><h3>No readings yet</h3><p>Add a reading to start building your history.</p></div>
  }
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Date</th><th>Time slot</th><th>Glucose</th>{showActions && <th><span className="sr-only">Actions</span></th>}</tr></thead>
        <tbody>{readings.map((reading) => (
          <tr key={reading.id}>
            <td>{reading.readingDate}</td>
            <td>{reading.timeSlot}</td>
            <td><strong>{reading.glucoseMgDl}</strong> mg/dL</td>
            {showActions && <td className="row-actions">
              <Link className="text-button" to={`/readings/${reading.id}/edit`}>Edit</Link>
              <button className="text-button danger-text" type="button" disabled={deletingId === reading.id} onClick={() => onDelete(reading)}>
                {deletingId === reading.id ? 'Deleting…' : 'Delete'}
              </button>
            </td>}
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

function AppLayout({ user, onLogout, children }) {
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutError('')
    setLoggingOut(true)
    try {
      await request('/api/auth/logout', { method: 'POST' })
      onLogout()
      navigate('/login', { replace: true })
    } catch (error) {
      setLogoutError(error.message)
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/dashboard">Sweety</Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/readings/new">Add reading</NavLink>
          <NavLink to="/history">History</NavLink>
          <NavLink to="/reports">Reports</NavLink>
        </nav>
        <div className="account-actions"><span className="account-email">{user.email}</span><button className="quiet-button" type="button" onClick={handleLogout} disabled={loggingOut}>{loggingOut ? 'Logging out…' : 'Log out'}</button></div>
      </header>
      {logoutError && <p className="form-error page-error" role="alert">{logoutError}</p>}
      {children}
    </div>
  )
}

function DashboardPage() {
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

function Metric({ label, value, suffix }) {
  return <article className="metric-card"><p>{label}</p><strong>{value === null || value === undefined ? '—' : value}</strong>{suffix && <span>{suffix}</span>}</article>
}

function ReadingFormPage() {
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

function HistoryPage() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [result, setResult] = useState(null)
  const [deletingId, setDeletingId] = useState('')
  const filterKey = `${from}|${to}`

  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    request(`/api/readings${params.size ? `?${params}` : ''}`)
      .then(({ readings }) => { if (active) setResult({ filterKey, readings, error: '' }) })
      .catch((requestError) => { if (active) setResult({ filterKey, readings: [], error: requestError.message }) })
    return () => { active = false }
  }, [from, to, filterKey])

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
      <section className="panel filters-panel"><label>From<input type="date" max={todayString()} value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>To<input type="date" max={todayString()} value={to} onChange={(event) => setTo(event.target.value)} /></label><button type="button" className="quiet-button" onClick={() => { setFrom(''); setTo('') }}>Clear dates</button></section>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="panel">{loading ? <p className="loading" role="status">Loading readings…</p> : <ReadingList readings={readings} onDelete={handleDelete} deletingId={deletingId} />}</section>
    </main>
  )
}

function ReportsPage() {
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

function ReportCard({ title, report, showReadings }) {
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

function AppRoutes() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let active = true
    request('/api/auth/me')
      .then(({ user: currentUser }) => { if (active) setUser(currentUser) })
      .catch(() => { if (active) setUser(null) })
      .finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [])

  if (checking) return <main className="loading" role="status">Checking your session…</main>

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" onAuthenticated={setUser} />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" onAuthenticated={setUser} />} />
      <Route path="/dashboard" element={user ? <AppLayout user={user} onLogout={() => setUser(null)}><DashboardPage /></AppLayout> : <Navigate to="/login" replace />} />
      <Route path="/readings/new" element={user ? <AppLayout user={user} onLogout={() => setUser(null)}><ReadingFormPage /></AppLayout> : <Navigate to="/login" replace />} />
      <Route path="/readings/:readingId/edit" element={user ? <AppLayout user={user} onLogout={() => setUser(null)}><ReadingFormPage /></AppLayout> : <Navigate to="/login" replace />} />
      <Route path="/history" element={user ? <AppLayout user={user} onLogout={() => setUser(null)}><HistoryPage /></AppLayout> : <Navigate to="/login" replace />} />
      <Route path="/reports" element={user ? <AppLayout user={user} onLogout={() => setUser(null)}><ReportsPage /></AppLayout> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}

export default App

