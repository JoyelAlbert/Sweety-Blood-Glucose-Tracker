ALTER TABLE glucose_readings
  ADD CONSTRAINT glucose_readings_time_slot_check
  CHECK (time_slot IN (
    'Morning – Fasting (before breakfast)',
    'After breakfast – After eating',
    'After lunch – After eating',
    'After dinner – After eating'
  ));
