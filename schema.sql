-- HealYou Health Coaching Schema
-- Run once against your Neon / PostgreSQL database

CREATE TABLE IF NOT EXISTS coaches (
  id         SERIAL PRIMARY KEY,
  email      TEXT UNIQUE NOT NULL,
  name       TEXT NOT NULL,
  bio        TEXT,
  avatar_url TEXT,
  active     BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id               SERIAL PRIMARY KEY,
  coach_id         INTEGER REFERENCES coaches(id) ON DELETE SET NULL,
  client_name      TEXT NOT NULL,
  client_email     TEXT NOT NULL,
  client_phone     TEXT,
  scheduled_at     TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  status           TEXT DEFAULT 'scheduled',
  -- status: scheduled | completed | cancelled | no_show
  appointment_type TEXT DEFAULT 'initial',
  -- appointment_type: initial | follow_up | check_in
  intake_notes     TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coaching_notes (
  id                  SERIAL PRIMARY KEY,
  appointment_id      INTEGER REFERENCES appointments(id) ON DELETE CASCADE UNIQUE,
  coach_id            INTEGER REFERENCES coaches(id),
  stage_of_change     TEXT,
  -- precontemplation | contemplation | preparation | action | maintenance | relapse
  presenting_concern  TEXT,
  client_goals        TEXT,
  motivational_factors TEXT,
  barriers            TEXT,
  action_steps        TEXT,
  follow_up_plan      TEXT,
  session_notes       TEXT,
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coach_availability (
  id          SERIAL PRIMARY KEY,
  coach_id    INTEGER REFERENCES coaches(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sun … 6=Sat
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  active      BOOLEAN DEFAULT true,
  UNIQUE (coach_id, day_of_week, start_time)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_appointments_coach    ON appointments(coach_id);
CREATE INDEX IF NOT EXISTS idx_appointments_scheduled ON appointments(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_coaching_notes_appt   ON coaching_notes(appointment_id);
CREATE INDEX IF NOT EXISTS idx_availability_coach    ON coach_availability(coach_id);
