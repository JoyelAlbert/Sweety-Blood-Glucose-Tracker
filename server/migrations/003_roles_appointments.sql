ALTER TABLE users
  ADD COLUMN role TEXT NOT NULL DEFAULT 'patient'
  CHECK (role IN ('patient', 'doctor'));

CREATE TABLE appointment_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT appointment_requests_distinct_users CHECK (patient_id <> doctor_id)
);

CREATE UNIQUE INDEX appointment_requests_one_pending_per_pair
  ON appointment_requests (patient_id, doctor_id)
  WHERE status = 'pending';
CREATE INDEX appointment_requests_doctor_status_idx
  ON appointment_requests (doctor_id, status, requested_at DESC);

CREATE TABLE doctor_patient_links (
  doctor_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  appointment_request_id UUID NOT NULL UNIQUE REFERENCES appointment_requests (id),
  linked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (doctor_id, patient_id),
  CONSTRAINT doctor_patient_links_distinct_users CHECK (doctor_id <> patient_id)
);
