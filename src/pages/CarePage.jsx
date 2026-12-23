import { useEffect, useState } from 'react'
import { request } from '../lib/api.js'

export function CarePage() {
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
