import { useEffect, useState } from 'react'
import { request } from '../lib/api.js'
import { ReadingList } from '../components/ReadingList.jsx'

export function DoctorPage() {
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
