-- SCHEMA FOR USER TABLE
CREATE TYPE user_role AS ENUM ('admin', 'member');
 
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'member',
  created_at    TIMESTAMP NOT NULL DEFAULT now()
);

-- SCHEMA FOR LEAD TABLE
CREATE TYPE lead_status AS ENUM ('new', 'contacted', 'qualified', 'closed');
 
CREATE TABLE leads (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  contact_info TEXT NOT NULL,
  status       lead_status NOT NULL DEFAULT 'new',
  assigned_to  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT now(),
  updated_at   TIMESTAMP NOT NULL DEFAULT now()
);

-- SCHEMA FOR LEAD NOTES TABLE
CREATE TABLE lead_notes (
  id         SERIAL PRIMARY KEY,
  lead_id    INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  author_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  content    TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- SCHEMA FOR ACTIVITY LOG TABLE
CREATE TABLE activity_log (
  id           SERIAL PRIMARY KEY,
  lead_id      INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  action       TEXT NOT NULL,
  performed_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at   TIMESTAMP NOT NULL DEFAULT now()
);