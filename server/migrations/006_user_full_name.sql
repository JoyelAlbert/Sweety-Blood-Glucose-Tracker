ALTER TABLE users
  ADD COLUMN full_name TEXT NOT NULL DEFAULT 'Sweety User'
  CHECK (char_length(full_name) BETWEEN 2 AND 100);
