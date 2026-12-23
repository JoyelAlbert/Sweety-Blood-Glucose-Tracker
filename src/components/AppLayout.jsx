import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { request } from '../lib/api.js'

export function AppLayout({ user, onLogout, children }) {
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
