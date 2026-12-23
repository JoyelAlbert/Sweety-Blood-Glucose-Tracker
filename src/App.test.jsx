import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'

function response(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  }
}

function setAuthenticatedFetch(extraHandler = () => response(404, { error: { message: 'Not found' } })) {
  vi.stubGlobal('fetch', vi.fn((input, options = {}) => {
    const path = new URL(input, window.location.origin).pathname
    if (path === '/api/auth/me') return Promise.resolve(response(200, { user: { id: 'user-1', email: 'test@example.test', role: 'patient' } }))
    return Promise.resolve(extraHandler(path, options))
  }))
}

describe('reading frontend flows', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/readings/new')
  })

  it('shows inline validation and does not submit a decimal glucose value', async () => {
    const user = userEvent.setup()
    setAuthenticatedFetch()
    render(<App />)

    await screen.findByRole('heading', { name: 'Add a reading' })
    fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '45.5' } })
    await user.click(screen.getByRole('button', { name: 'Save reading' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('whole number from 40 to 600')
    expect(fetch.mock.calls.some(([, options]) => options?.method === 'POST')).toBe(false)
  })

  it('submits a valid reading and navigates to history', async () => {
    const user = userEvent.setup()
    const createdReading = {
      id: 'reading-1', readingDate: '2025-06-10',
      timeSlot: 'Morning – Fasting (before breakfast)', glucoseMgDl: 120,
    }
    setAuthenticatedFetch((path, options) => {
      if (path === '/api/readings' && options.method === 'POST') return response(201, { reading: createdReading })
      if (path === '/api/readings' && (!options.method || options.method === 'GET')) return response(200, { readings: [createdReading] })
      return response(404, { error: { message: 'Not found' } })
    })
    render(<App />)

    await screen.findByRole('heading', { name: 'Add a reading' })
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2025-06-10' } })
    fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '120' } })
    await user.click(screen.getByRole('button', { name: 'Save reading' }))

    expect(await screen.findByRole('heading', { name: 'Reading history' })).toBeInTheDocument()
    expect(await screen.findByText('120')).toBeInTheDocument()
    const postCall = fetch.mock.calls.find(([path, options]) => path === '/api/readings' && options.method === 'POST')
    expect(JSON.parse(postCall[1].body)).toMatchObject({ readingDate: '2025-06-10', glucoseMgDl: 120 })
  })

  it('shows backend validation failures on the form', async () => {
    const user = userEvent.setup()
    setAuthenticatedFetch((path, options) => {
      if (path === '/api/readings' && options.method === 'POST') {
        return response(409, { error: { message: 'A maximum of four readings is allowed per day' } })
      }
      return response(404, { error: { message: 'Not found' } })
    })
    render(<App />)

    await screen.findByRole('heading', { name: 'Add a reading' })
    fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '120' } })
    await user.click(screen.getByRole('button', { name: 'Save reading' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('A maximum of four readings is allowed per day')
  })

  it('shows a useful empty state for reading history', async () => {
    window.history.pushState({}, '', '/history')
    setAuthenticatedFetch((path) => path === '/api/readings'
      ? response(200, { readings: [] })
      : response(404, { error: { message: 'Not found' } }))
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'No readings yet' })).toBeInTheDocument()
    expect(screen.getByText('Add a reading to start building your history.')).toBeInTheDocument()
  })

  it('submits full name, email, role, and password during signup', async () => {
    window.history.pushState({}, '', '/register')
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn((input) => {
      const path = new URL(input, window.location.origin).pathname
      if (path === '/api/auth/me') return Promise.resolve(response(401, { error: { message: 'Authentication required' } }))
      if (path === '/api/auth/register') return Promise.resolve(response(201, { user: { id: 'patient-2', fullName: 'Test Patient', email: 'patient@example.test', role: 'patient' } }))
      return Promise.resolve(response(404, { error: { message: 'Not found' } }))
    }))
    render(<App />)

    await screen.findByRole('heading', { name: 'Create your account' })
    await user.type(screen.getByLabelText('Full name'), 'Test Patient')
    await user.type(screen.getByLabelText('Email'), 'patient@example.test')
    await user.type(screen.getByLabelText('Password'), 'Patient-password-2026')
    await user.type(screen.getByLabelText('Confirm password'), 'Patient-password-2026')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    const signupCall = fetch.mock.calls.find(([path, options]) => path === '/api/auth/register' && options.method === 'POST')
    expect(JSON.parse(signupCall[1].body)).toMatchObject({ fullName: 'Test Patient', email: 'patient@example.test', role: 'patient' })
  })
})
