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
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState('patient')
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
        body: JSON.stringify({ ...(isRegistering ? { fullName } : {}), email, password, role }),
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
          {isRegistering && <><label htmlFor="full-name">Full name</label><input id="full-name" name="fullName" type="text" autoComplete="name" required minLength="2" maxLength="100" value={fullName} onChange={(event) => setFullName(event.target.value)} /></>}
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength="254" value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="account-role">I am a</label>
          <select id="account-role" value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="patient">Patient</option>
            <option value="doctor">Doctor</option>
          </select>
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
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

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

  async function handleDeleteAccount(event) {
    event.preventDefault()
    setDeleteError('')
    setDeleting(true)
    try {
      await request('/api/auth/me', { method: 'DELETE', body: JSON.stringify({ password: deletePassword }) })
      onLogout()
      navigate('/login', { replace: true })
    } catch (error) { setDeleteError(error.message) }
    finally { setDeleting(false) }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/dashboard">Sweety</Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/dashboard">Dashboard</NavLink>
          {user.role === 'patient' ? <>
            <NavLink to="/readings/new">Add reading</NavLink>
            <NavLink to="/history">History</NavLink>
            <NavLink to="/reports">Reports</NavLink>
            <NavLink to="/care">Doctors</NavLink>
          </> : <NavLink to="/doctor">Patients</NavLink>}
        </nav>
        <div className="account-actions"><span className="account-email">{user.fullName || user.email}</span><button className="quiet-button" type="button" onClick={handleLogout} disabled={loggingOut}>{loggingOut ? 'Logging out…' : 'Log out'}</button><button className="text-button danger-text" type="button" onClick={() => { setDeletePassword(''); setDeleteError(''); setDeleteOpen(true) }}>Delete account</button></div>
      </header>
      {logoutError && <p className="form-error page-error" role="alert">{logoutError}</p>}
      {deleteOpen && <div className="dialog-backdrop"><section className="auth-card delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title"><h2 id="delete-title">Delete your account?</h2><p className="intro">This permanently removes your account, readings, and care links. Enter your password to confirm.</p><form onSubmit={handleDeleteAccount}><label htmlFor="delete-password">Password</label><input id="delete-password" type="password" autoComplete="current-password" required value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />{deleteError && <p role="alert" className="form-error">{deleteError}</p>}<div className="form-actions"><button type="button" className="quiet-button" onClick={() => setDeleteOpen(false)}>Cancel</button><button type="submit" className="danger-button" disabled={deleting}>{deleting ? 'Deleting…' : 'Permanently delete'}</button></div></form></section></div>}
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

function CarePage() {
  const [doctors, setDoctors] = useState([])
  const [requests, setRequests] = useState([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([request('/api/care/doctors'), request('/api/care/appointments')])
      .then(([doctorResult, requestResult]) => {
        if (active) {
          setDoctors(doctorResult.doctors)
          setRequests(requestResult.appointmentRequests)
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [])

  async function requestAppointment(doctor) {
    setError('')
    setMessage('')
    setBusyId(doctor.id)
    try {
      const { appointmentRequest } = await request(`/api/care/appointments/${doctor.id}`, { method: 'POST' })
      setRequests((current) => [{ ...appointmentRequest, doctorId: doctor.id, doctorEmail: doctor.email }, ...current])
      setMessage('Appointment request sent.')
    } catch (requestError) { setError(requestError.message) }
    finally { setBusyId('') }
  }

  const filteredDoctors = doctors.filter((doctor) => doctor.email.toLowerCase().includes(search.toLowerCase()))
  const latestByDoctor = new Map()
  for (const item of requests) if (!latestByDoctor.has(item.doctorId)) latestByDoctor.set(item.doctorId, item)

  return (
    <main className="page-content">
      <div className="page-heading"><div><p className="eyebrow">CARE TEAM</p><h1>Find a doctor</h1><p className="muted">Request an appointment to share your readings with a doctor.</p></div></div>
      <section className="panel"><label className="search-label" htmlFor="doctor-search">Search doctors</label><input id="doctor-search" className="search-input" type="search" placeholder="Search by email" value={search} onChange={(event) => setSearch(event.target.value)} /></section>
      {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="success-message" role="status">{message}</p>}
      <section className="doctor-grid">{filteredDoctors.length ? filteredDoctors.map((doctor) => {
        const appointment = latestByDoctor.get(doctor.id)
        return <article className="panel doctor-card" key={doctor.id}><div><p className="eyebrow">DOCTOR</p><h2>{doctor.email}</h2>{appointment && <p className="muted">Request: {appointment.status}</p>}</div><button className="primary-button" disabled={busyId === doctor.id || appointment?.status === 'pending' || appointment?.status === 'accepted'} onClick={() => requestAppointment(doctor)}>{busyId === doctor.id ? 'Sending…' : appointment?.status === 'pending' ? 'Request pending' : appointment?.status === 'accepted' ? 'Connected' : 'Request appointment'}</button></article>
      }) : <div className="panel empty-state"><h3>No doctors found</h3><p>Try a different search.</p></div>}</section>
      <section className="panel"><div className="section-heading"><div><h2>Appointment requests</h2><p className="muted">Accepted doctors can view your readings. You continue to manage them.</p></div></div>{requests.length ? <ul className="simple-list">{requests.map((item) => <li key={item.id}><span>{item.doctorEmail}</span><strong className={`status-${item.status}`}>{item.status}</strong></li>)}</ul> : <p className="muted">No requests yet.</p>}</section>
    </main>
  )
}

function DoctorPage() {
  const [requests, setRequests] = useState([])
  const [patients, setPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState('')
  const [readingsResult, setReadingsResult] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const loadData = async () => {
    const [requestResult, patientResult] = await Promise.all([
      request('/api/care/doctor/appointments'), request('/api/care/doctor/patients'),
    ])
    setRequests(requestResult.appointmentRequests)
    setPatients(patientResult.patients)
  }

  useEffect(() => {
    let active = true
    Promise.all([request('/api/care/doctor/appointments'), request('/api/care/doctor/patients')])
      .then(([requestResult, patientResult]) => {
        if (active) { setRequests(requestResult.appointmentRequests); setPatients(patientResult.patients) }
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [])

  async function decide(item, decision) {
    setBusyId(item.id)
    setError('')
    setMessage('')
    try {
      await request(`/api/care/doctor/appointments/${item.id}`, { method: 'PATCH', body: JSON.stringify({ decision }) })
      await loadData()
      setMessage(`Appointment request ${decision}.`)
    } catch (requestError) { setError(requestError.message) }
    finally { setBusyId('') }
  }

  useEffect(() => {
    if (!selectedPatient) return
    let active = true
    request(`/api/care/doctor/patients/${selectedPatient}/readings?page=1&pageSize=20`)
      .then((result) => { if (active) setReadingsResult({ patientId: selectedPatient, ...result }) })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [selectedPatient])

  const patientReadings = readingsResult?.patientId === selectedPatient ? readingsResult.readings : []
  const patientPagination = readingsResult?.patientId === selectedPatient ? readingsResult.pagination : null

  return (
    <main className="page-content">
      <div className="page-heading"><div><p className="eyebrow">DOCTOR WORKSPACE</p><h1>Patient dashboard</h1><p className="muted">Review requests and readings shared by connected patients.</p></div></div>
      {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="success-message" role="status">{message}</p>}
      <section className="panel"><h2>Appointment requests</h2>{requests.filter((item) => item.status === 'pending').length ? <ul className="simple-list">{requests.filter((item) => item.status === 'pending').map((item) => <li key={item.id}><span>{item.patientEmail}</span><div className="request-actions"><button className="primary-button" disabled={busyId === item.id} onClick={() => decide(item, 'accepted')}>Accept</button><button className="quiet-button" disabled={busyId === item.id} onClick={() => decide(item, 'rejected')}>Reject</button></div></li>)}</ul> : <p className="muted">No pending requests.</p>}</section>
      <section className="panel"><h2>Connected patients</h2>{patients.length ? <><label className="search-label" htmlFor="patient-select">Select a patient</label><select className="search-input" id="patient-select" value={selectedPatient} onChange={(event) => setSelectedPatient(event.target.value)}><option value="">Choose a patient</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.email}</option>)}</select>{selectedPatient && <div className="doctor-reading-list"><h3>Shared readings</h3>{patientPagination && <p className="muted">Showing {patientReadings.length} of {patientPagination.total}</p>}<ReadingList readings={patientReadings} showActions={false} /></div>}</> : <p className="muted">Accepted patient requests will appear here.</p>}</section>
    </main>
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
      <Route path="/dashboard" element={user?.role === 'doctor' || user?.role === 'patient' ? <AppLayout user={user} onLogout={() => setUser(null)}>{user.role === 'doctor' ? <DoctorPage /> : <DashboardPage />}</AppLayout> : <Navigate to="/login" replace />} />
      <Route path="/readings/new" element={user?.role === 'patient' ? <AppLayout user={user} onLogout={() => setUser(null)}><ReadingFormPage /></AppLayout> : <Navigate to="/dashboard" replace />} />
      <Route path="/readings/:readingId/edit" element={user?.role === 'patient' ? <AppLayout user={user} onLogout={() => setUser(null)}><ReadingFormPage /></AppLayout> : <Navigate to="/dashboard" replace />} />
      <Route path="/history" element={user?.role === 'patient' ? <AppLayout user={user} onLogout={() => setUser(null)}><HistoryPage /></AppLayout> : <Navigate to="/dashboard" replace />} />
      <Route path="/reports" element={user?.role === 'patient' ? <AppLayout user={user} onLogout={() => setUser(null)}><ReportsPage /></AppLayout> : <Navigate to="/dashboard" replace />} />
      <Route path="/care" element={user?.role === 'patient' ? <AppLayout user={user} onLogout={() => setUser(null)}><CarePage /></AppLayout> : <Navigate to="/dashboard" replace />} />
      <Route path="/doctor" element={user?.role === 'doctor' ? <AppLayout user={user} onLogout={() => setUser(null)}><DoctorPage /></AppLayout> : <Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}

export default App

