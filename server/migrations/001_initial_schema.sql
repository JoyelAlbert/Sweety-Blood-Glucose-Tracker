CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX users_email_case_insensitive_unique
  ON users (lower(email));

CREATE TABLE glucose_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id),
  reading_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  glucose_mg_dl INTEGER NOT NULL CHECK (glucose_mg_dl BETWEEN 40 AND 600),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT glucose_readings_user_date_slot_unique
    UNIQUE (user_id, reading_date, time_slot)
);

CREATE INDEX glucose_readings_user_date_idx
  ON glucose_readings (user_id, reading_date);
