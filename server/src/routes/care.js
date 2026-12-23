import { Router } from 'express'
import { pool } from '../db/pool.js'
import { requireAuth } from '../middleware/require-auth.js'
import { requireRole } from '../middleware/require-role.js'
import * as readingRepository from '../readings/reading-repository.js'
import { validateDateFilter } from '../readings/reading-validation.js'

const router = Router()
router.use(requireAuth)
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

router.get('/doctors', requireRole('patient'), async (request, response, next) => {
  try {
    const result = await pool.query("SELECT id, email FROM users WHERE role = 'doctor' ORDER BY lower(email)")
    return response.json({ doctors: result.rows })
  } catch (error) { return next(error) }
})

router.post('/appointments/:doctorId', requireRole('patient'), async (request, response, next) => {
  if (!uuidPattern.test(request.params.doctorId)) return response.status(400).json({ error: { message: 'Doctor ID is invalid' } })
  try {
    const doctor = await pool.query("SELECT id FROM users WHERE id = $1 AND role = 'doctor'", [request.params.doctorId])
    if (doctor.rowCount === 0) return response.status(404).json({ error: { message: 'Doctor not found' } })
    const result = await pool.query(
      `INSERT INTO appointment_requests (patient_id, doctor_id) VALUES ($1, $2)
       ON CONFLICT (patient_id, doctor_id) WHERE status = 'pending' DO NOTHING
       RETURNING id, patient_id AS "patientId", doctor_id AS "doctorId", status, requested_at AS "requestedAt"`,
      [request.user.id, request.params.doctorId],
    )
    if (!result.rowCount) return response.status(409).json({ error: { message: 'A pending request already exists for this doctor' } })
    return response.status(201).json({ appointmentRequest: result.rows[0] })
  } catch (error) { return next(error) }
})

router.get('/appointments', requireRole('patient'), async (request, response, next) => {
  try {
    const result = await pool.query(
      `SELECT ar.id, ar.status, ar.requested_at AS "requestedAt", ar.updated_at AS "updatedAt",
              u.id AS "doctorId", u.email AS "doctorEmail"
       FROM appointment_requests ar JOIN users u ON u.id = ar.doctor_id
       WHERE ar.patient_id = $1 ORDER BY ar.requested_at DESC`, [request.user.id])
    return response.json({ appointmentRequests: result.rows })
  } catch (error) { return next(error) }
})

router.get('/doctor/appointments', requireRole('doctor'), async (request, response, next) => {
  try {
    const result = await pool.query(
      `SELECT ar.id, ar.status, ar.requested_at AS "requestedAt", u.id AS "patientId", u.email AS "patientEmail"
       FROM appointment_requests ar JOIN users u ON u.id = ar.patient_id
       WHERE ar.doctor_id = $1 ORDER BY ar.requested_at DESC`, [request.user.id])
    return response.json({ appointmentRequests: result.rows })
  } catch (error) { return next(error) }
})

router.patch('/doctor/appointments/:requestId', requireRole('doctor'), async (request, response, next) => {
  if (!uuidPattern.test(request.params.requestId)) return response.status(400).json({ error: { message: 'Request ID is invalid' } })
  const { decision } = request.body ?? {}
  if (!['accepted', 'rejected'].includes(decision)) return response.status(400).json({ error: { message: 'Decision must be accepted or rejected' } })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await client.query(
      `UPDATE appointment_requests SET status = $3, updated_at = now()
       WHERE id = $1 AND doctor_id = $2 AND status = 'pending'
       RETURNING id, patient_id AS "patientId", doctor_id AS "doctorId", status`,
      [request.params.requestId, request.user.id, decision])
    if (!result.rowCount) {
      await client.query('ROLLBACK')
      return response.status(404).json({ error: { message: 'Pending appointment request not found' } })
    }
    if (decision === 'accepted') {
      await client.query(
        `INSERT INTO doctor_patient_links (doctor_id, patient_id, appointment_request_id)
         VALUES ($1, $2, $3) ON CONFLICT (doctor_id, patient_id) DO NOTHING`,
        [request.user.id, result.rows[0].patientId, result.rows[0].id])
    }
    await client.query('COMMIT')
    return response.json({ appointmentRequest: result.rows[0] })
  } catch (error) {
    await client.query('ROLLBACK')
    return next(error)
  } finally { client.release() }
})

router.get('/doctor/patients', requireRole('doctor'), async (request, response, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, link.linked_at AS "linkedAt"
       FROM doctor_patient_links link JOIN users u ON u.id = link.patient_id
       WHERE link.doctor_id = $1 ORDER BY lower(u.email)`, [request.user.id])
    return response.json({ patients: result.rows })
  } catch (error) { return next(error) }
})

router.get('/doctor/patients/:patientId/readings', requireRole('doctor'), async (request, response, next) => {
  if (!uuidPattern.test(request.params.patientId)) return response.status(400).json({ error: { message: 'Patient ID is invalid' } })
  const { date, from, to } = request.query
  if (date !== undefined && (!validateDateFilter(date) || from !== undefined || to !== undefined)) return response.status(400).json({ error: { message: 'Invalid date filter' } })
  if ((from !== undefined && !validateDateFilter(from)) || (to !== undefined && !validateDateFilter(to)) || (from && to && from > to)) return response.status(400).json({ error: { message: 'Invalid date range' } })
  const page = request.query.page === undefined ? 1 : Number(request.query.page)
  const pageSize = request.query.pageSize === undefined ? 20 : Number(request.query.pageSize)
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) return response.status(400).json({ error: { message: 'Invalid pagination values' } })
  try {
    const link = await pool.query('SELECT 1 FROM doctor_patient_links WHERE doctor_id = $1 AND patient_id = $2', [request.user.id, request.params.patientId])
    if (!link.rowCount) return response.status(404).json({ error: { message: 'Patient not found' } })
    return response.json(await readingRepository.findMany(pool, request.params.patientId, { date, from, to, page, pageSize }))
  } catch (error) { return next(error) }
})

export default router
