UPDATE users SET role = 'doctor' WHERE role = 'doctor_pending';

ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('patient', 'doctor'));
