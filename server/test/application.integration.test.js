import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { app } from '../src/app.js'
import { pool } from '../src/db/pool.js'

const slots = [
  'Morning \u2013 Fasting (before breakfast)',
  'After breakfast \u2013 After eating',
  'After lunch \u2013 After eating',
  'After dinner \u2013 After eating',
]

test('Phase 1â€“4 database, authentication, readings, and reports', async () => {
  const server = app.listen(0)
  await once(server, 'listening')
  const baseUrl = `http://127.0.0.1:${server.address().port}`
  const createdUserIds = []

  async function call(path, { method = 'GET', body, cookie } = {}) {
    const headers = {}
    if (body !== undefined) headers['content-type'] = 'application/json'
    if (cookie) headers.cookie = cookie
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const payload = response.status === 204 ? null : await response.json()
    return { response, payload }
  }

  async function register() {
    const email = `phase-test-${randomUUID()}@example.test`
    const password = 'Integration-test-password-2026'
    const result = await call('/api/auth/register', {
      method: 'POST',
      body: { fullName: 'Phase Test Patient', email, password },
    })
    assert.equal(result.response.status, 201)
    assert.equal(typeof result.payload.user.id, 'string')
    assert.equal(result.payload.user.fullName, 'Phase Test Patient')
    assert.equal(result.payload.user.password_hash, undefined)
    const cookieHeader = result.response.headers.getSetCookie()[0]
    assert.match(cookieHeader, /HttpOnly/i)
    createdUserIds.push(result.payload.user.id)
    return { email, password, userId: result.payload.user.id, cookie: cookieHeader.split(';')[0] }
  }

  try {
    const health = await call('/api/health')
    assert.equal(health.response.status, 200)
    assert.equal(health.payload.database, 'connected')

    const migrations = await pool.query(
      'SELECT migration_name FROM schema_migrations ORDER BY migration_name',
    )
    assert.deepEqual(migrations.rows.map((row) => row.migration_name), [
      '001_initial_schema.sql',
      '002_reading_time_slots.sql',
      '003_roles_appointments.sql',
      '004_pending_doctor_role.sql',
      '005_activate_pending_doctors.sql',
      '006_user_full_name.sql',
    ])

    const primary = await register()
    const patientRole = await call('/api/auth/me', { cookie: primary.cookie })
    assert.equal(patientRole.payload.user.role, 'patient')

    const newDoctorEmail = `new-doctor-${randomUUID()}@example.test`
    const newDoctorPassword = 'New-doctor-password-2026'
    const newDoctor = await call('/api/auth/register', {
      method: 'POST', body: { fullName: 'New Doctor', email: newDoctorEmail, password: newDoctorPassword, role: 'doctor' },
    })
    assert.equal(newDoctor.response.status, 201)
    assert.equal(newDoctor.payload.user.role, 'doctor')
    createdUserIds.push(newDoctor.payload.user.id)
    const newDoctorLogin = await call('/api/auth/login', {
      method: 'POST', body: { email: newDoctorEmail, password: newDoctorPassword, role: 'doctor' },
    })
    assert.equal(newDoctorLogin.payload.user.role, 'doctor')
    const newDoctorCookie = newDoctorLogin.response.headers.getSetCookie()[0].split(';')[0]
    assert.equal((await call('/api/care/doctor/appointments', { cookie: newDoctorCookie })).response.status, 200)
    assert.equal((await call('/api/auth/login', {
      method: 'POST', body: { email: primary.email, password: primary.password, role: 'doctor' },
    })).response.status, 403)
    const duplicate = await call('/api/auth/register', {
      method: 'POST', body: { fullName: 'Phase Test Patient', email: primary.email.toUpperCase(), password: primary.password },
    })
    assert.equal(duplicate.response.status, 409)
    const wrongPassword = await call('/api/auth/login', {
      method: 'POST', body: { email: primary.email, password: 'Wrong-password-2026' },
    })
    assert.equal(wrongPassword.response.status, 401)
    const login = await call('/api/auth/login', {
      method: 'POST', body: { email: primary.email, password: primary.password },
    })
    assert.equal(login.response.status, 200)
    const authCookie = login.response.headers.getSetCookie()[0].split(';')[0]
    assert.equal((await call('/api/auth/me', { cookie: authCookie })).response.status, 200)
    assert.equal((await call('/api/readings')).response.status, 401)

    const secondUser = await register()
    await pool.query("UPDATE users SET role = 'doctor' WHERE id = $1", [secondUser.userId])
    const doctorLogin = await call('/api/auth/login', { method: 'POST', body: { email: secondUser.email, password: secondUser.password } })
    assert.equal(doctorLogin.payload.user.role, 'doctor')
    const doctorCookie = doctorLogin.response.headers.getSetCookie()[0].split(';')[0]
    const doctors = await call('/api/care/doctors', { cookie: primary.cookie })
    assert.equal(doctors.payload.doctors.some((doctor) => doctor.id === secondUser.userId), true)
    const appointment = await call(`/api/care/appointments/${secondUser.userId}`, { method: 'POST', cookie: primary.cookie })
    assert.equal(appointment.response.status, 201)
    assert.equal((await call(`/api/care/doctor/patients/${primary.userId}/readings`, { cookie: doctorCookie })).response.status, 404)
    const decision = await call(`/api/care/doctor/appointments/${appointment.payload.appointmentRequest.id}`, {
      method: 'PATCH', cookie: doctorCookie, body: { decision: 'accepted' },
    })
    assert.equal(decision.response.status, 200)
    assert.equal((await call('/api/care/doctor/patients', { cookie: primary.cookie })).response.status, 403)
    assert.equal((await call('/api/readings', { cookie: doctorCookie })).response.status, 403)
    const fixture = [
      ['2025-05-01', slots[0], 100],
      ['2025-05-31', slots[3], 300],
      ['2025-06-01', slots[0], 250],
      ['2025-06-10', slots[0], 150],
      ['2025-06-10', slots[1], 200],
      ['2025-06-11', slots[0], 400],
    ]
    const readings = []
    for (const [readingDate, timeSlot, glucoseMgDl] of fixture) {
      const created = await call('/api/readings', {
        method: 'POST', cookie: authCookie,
        body: { readingDate, timeSlot, glucoseMgDl },
      })
      assert.equal(created.response.status, 201)
      readings.push(created.payload.reading)
    }
    const sharedReadings = await call(`/api/care/doctor/patients/${primary.userId}/readings?pageSize=1`, { cookie: doctorCookie })
    assert.equal(sharedReadings.payload.pagination.total, 6)
    assert.equal(sharedReadings.payload.readings.length, 1)

    const invalidInputs = [
      { readingDate: '2025-06-10', timeSlot: slots[2], glucoseMgDl: 39 },
      { readingDate: '2025-06-10', timeSlot: slots[2], glucoseMgDl: 601 },
      { readingDate: '2025-06-10', timeSlot: slots[2], glucoseMgDl: 150.5 },
      { readingDate: '2025-06-10', timeSlot: 'unsupported slot', glucoseMgDl: 150 },
      { readingDate: '9999-12-31', timeSlot: slots[2], glucoseMgDl: 150 },
      { readingDate: '2025-02-30', timeSlot: slots[2], glucoseMgDl: 150 },
    ]
    for (const body of invalidInputs) {
      const invalid = await call('/api/readings', { method: 'POST', cookie: authCookie, body })
      assert.equal(invalid.response.status, 400)
    }

    const duplicateSlot = await call('/api/readings', {
      method: 'POST', cookie: authCookie,
      body: { readingDate: '2025-06-10', timeSlot: slots[0], glucoseMgDl: 180 },
    })
    assert.equal(duplicateSlot.response.status, 409)

    await assert.rejects(
      pool.query(
        'INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_mg_dl) VALUES ($1, $2, $3, $4)',
        [primary.userId, '2025-07-01', 'invalid database slot', 150],
      ),
      (error) => error.code === '23514',
    )
    await assert.rejects(
      pool.query(
        'INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_mg_dl) VALUES ($1, $2, $3, $4)',
        [randomUUID(), '2025-07-01', slots[0], 150],
      ),
      (error) => error.code === '23503',
    )

    const otherUserRead = await call(`/api/readings/${readings[0].id}`, { cookie: secondUser.cookie })
    assert.equal(otherUserRead.response.status, 403)
    const otherUserList = await call('/api/readings?date=2025-05-01', { cookie: secondUser.cookie })
    assert.equal(otherUserList.response.status, 403)
    const pageOne = await call('/api/readings?date=2025-06-10&page=1&pageSize=1', { cookie: primary.cookie })
    const pageTwo = await call('/api/readings?date=2025-06-10&page=2&pageSize=1', { cookie: primary.cookie })
    assert.equal(pageOne.payload.pagination.total, 2)
    assert.equal(pageOne.payload.pagination.totalPages, 2)
    assert.equal(pageOne.payload.readings.length, 1)
    assert.equal(pageTwo.payload.readings.length, 1)
    assert.notEqual(pageOne.payload.readings[0].id, pageTwo.payload.readings[0].id)

    const daily = await call('/api/reports/daily?date=2025-06-10', { cookie: authCookie })
    assert.deepEqual(
      [daily.payload.report.highest, daily.payload.report.lowest, daily.payload.report.average, daily.payload.report.totalCount],
      [200, 150, 175, 2],
    )
    const monthToDate = await call('/api/reports/month-to-date?date=2025-06-10', { cookie: authCookie })
    assert.deepEqual(
      [monthToDate.payload.report.highest, monthToDate.payload.report.lowest, monthToDate.payload.report.average, monthToDate.payload.report.totalCount],
      [250, 150, 200, 3],
    )
    const previousMonth = await call('/api/reports/previous-month?date=2025-06-10', { cookie: authCookie })
    assert.deepEqual(
      [previousMonth.payload.report.highest, previousMonth.payload.report.lowest, previousMonth.payload.report.average, previousMonth.payload.report.totalCount],
      [300, 100, 200, 2],
    )
    const emptyReport = await call('/api/reports/daily?date=2025-07-20', { cookie: authCookie })
    assert.deepEqual(
      [emptyReport.payload.report.highest, emptyReport.payload.report.lowest, emptyReport.payload.report.average, emptyReport.payload.report.totalCount, emptyReport.payload.report.readings.length],
      [null, null, null, 0, 0],
    )
    assert.equal((await call('/api/reports/daily?date=invalid', { cookie: authCookie })).response.status, 400)

    for (const [timeSlot, glucoseMgDl] of [[slots[2], 180], [slots[3], 220]]) {
      const created = await call('/api/readings', {
        method: 'POST', cookie: authCookie,
        body: { readingDate: '2025-06-10', timeSlot, glucoseMgDl },
      })
      assert.equal(created.response.status, 201)
      readings.push(created.payload.reading)
    }
    const fifthForDay = await call('/api/readings', {
      method: 'POST', cookie: authCookie,
      body: { readingDate: '2025-06-10', timeSlot: slots[0], glucoseMgDl: 190 },
    })
    assert.equal(fifthForDay.response.status, 409)

    for (const timeSlot of slots.slice(0, 3)) {
      const created = await call('/api/readings', {
        method: 'POST', cookie: authCookie,
        body: { readingDate: '2025-06-12', timeSlot, glucoseMgDl: 140 },
      })
      assert.equal(created.response.status, 201)
      readings.push(created.payload.reading)
    }
    const simultaneous = await Promise.all([140, 160].map((glucoseMgDl) => call('/api/readings', {
      method: 'POST', cookie: authCookie,
      body: { readingDate: '2025-06-12', timeSlot: slots[3], glucoseMgDl },
    })))
    assert.deepEqual(simultaneous.map(({ response }) => response.status).sort(), [201, 409])
    const concurrentDay = await call('/api/readings?date=2025-06-12', { cookie: authCookie })
    assert.equal(concurrentDay.payload.readings.length, 4)

    const updated = await call(`/api/readings/${readings[3].id}`, {
      method: 'PUT', cookie: authCookie,
      body: { readingDate: '2025-06-10', timeSlot: slots[0], glucoseMgDl: 160 },
    })
    assert.equal(updated.response.status, 200)
    assert.equal(updated.payload.reading.glucoseMgDl, 160)
    const deleted = await call(`/api/readings/${readings[3].id}`, { method: 'DELETE', cookie: authCookie })
    assert.equal(deleted.response.status, 204)
    assert.equal((await call(`/api/readings/${readings[3].id}`, { cookie: authCookie })).response.status, 404)

    const logout = await call('/api/auth/logout', { method: 'POST', cookie: authCookie })
    assert.equal(logout.response.status, 204)
    assert.match(logout.response.headers.getSetCookie()[0], /^sweety_token=;.*Expires=Thu, 01 Jan 1970/i)
    assert.equal((await call('/api/auth/me')).response.status, 401)

    const deleteUser = await register()
    const deleteLogin = await call('/api/auth/login', {
      method: 'POST', body: { email: deleteUser.email, password: deleteUser.password },
    })
    const deleteCookie = deleteLogin.response.headers.getSetCookie()[0].split(';')[0]
    const deleteReading = await call('/api/readings', {
      method: 'POST', cookie: deleteCookie,
      body: { readingDate: '2025-07-01', timeSlot: slots[0], glucoseMgDl: 115 },
    })
    assert.equal(deleteReading.response.status, 201)
    assert.equal((await call('/api/auth/me', { method: 'DELETE', cookie: deleteCookie, body: { password: 'wrong-password' } })).response.status, 401)
    assert.equal((await call('/api/auth/me', { method: 'DELETE', cookie: deleteCookie, body: { password: deleteUser.password } })).response.status, 204)
    assert.equal((await pool.query('SELECT id FROM users WHERE id = $1', [deleteUser.userId])).rowCount, 0)
    assert.equal((await pool.query('SELECT id FROM glucose_readings WHERE user_id = $1', [deleteUser.userId])).rowCount, 0)
  } finally {
    if (createdUserIds.length > 0) {
      await pool.query('DELETE FROM glucose_readings WHERE user_id = ANY($1::uuid[])', [createdUserIds])
      await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [createdUserIds])
    }
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    await pool.end()
  }
})


