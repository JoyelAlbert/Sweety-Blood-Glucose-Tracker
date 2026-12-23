import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthPage } from './auth/AuthPage.jsx'
import { AppLayout } from './components/AppLayout.jsx'
import { request } from './lib/api.js'
import { CarePage } from './pages/CarePage.jsx'
import { DashboardPage } from './pages/DashboardPage.jsx'
import { DoctorPage } from './pages/DoctorPage.jsx'
import { HistoryPage } from './pages/HistoryPage.jsx'
import { ReadingFormPage } from './pages/ReadingFormPage.jsx'
import { ReportsPage } from './pages/ReportsPage.jsx'
import './App.css'

function App() {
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

  const layout = (page) => <AppLayout user={user} onLogout={() => setUser(null)}>{page}</AppLayout>
  const patient = (page) => user?.role === 'patient' ? layout(page) : <Navigate to="/dashboard" replace />
  const doctor = (page) => user?.role === 'doctor' ? layout(page) : <Navigate to="/dashboard" replace />

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" onAuthenticated={setUser} />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" onAuthenticated={setUser} />} />
      <Route path="/dashboard" element={user?.role === 'doctor' ? layout(<DoctorPage />) : user?.role === 'patient' ? layout(<DashboardPage />) : <Navigate to="/login" replace />} />
      <Route path="/readings/new" element={patient(<ReadingFormPage />)} />
      <Route path="/readings/:readingId/edit" element={patient(<ReadingFormPage />)} />
      <Route path="/history" element={patient(<HistoryPage />)} />
      <Route path="/reports" element={patient(<ReportsPage />)} />
      <Route path="/care" element={patient(<CarePage />)} />
      <Route path="/doctor" element={doctor(<DoctorPage />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
