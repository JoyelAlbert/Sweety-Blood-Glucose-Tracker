import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { request } from '../lib/api.js'

export function AuthPage({ mode, onAuthenticated }) {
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
