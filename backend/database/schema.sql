-- ============================================================
-- EMS — MIT ADT University, School of Computing
-- Supabase PostgreSQL Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS TABLE
-- Roles: admin | coordinator | faculty | student
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(150) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          VARCHAR(20) NOT NULL CHECK (role IN ('admin','coordinator','faculty')),
  designation   VARCHAR(50) CHECK (designation IN ('assistant','associate','professor')),
  department    VARCHAR(100),
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SUBJECTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS subjects (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code          VARCHAR(20) UNIQUE NOT NULL,
  name          VARCHAR(150) NOT NULL,
  department    VARCHAR(100),
  year          INTEGER CHECK (year BETWEEN 1 AND 4),
  semester      INTEGER CHECK (semester BETWEEN 1 AND 8),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STUDENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS students (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  roll_number   VARCHAR(20) UNIQUE NOT NULL,
  name          VARCHAR(150) NOT NULL,
  email         VARCHAR(150),
  subject_code  VARCHAR(20) REFERENCES subjects(code) ON DELETE SET NULL,
  department    VARCHAR(100),
  year          INTEGER CHECK (year BETWEEN 1 AND 4),
  semester      INTEGER CHECK (semester BETWEEN 1 AND 8),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXAMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS exams (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  date            DATE NOT NULL,
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  department      VARCHAR(100),
  year            INTEGER,
  semester        INTEGER,
  student_count   INTEGER DEFAULT 0,
  required_invigilators INTEGER GENERATED ALWAYS AS (CEIL(student_count::NUMERIC / 35)) STORED,
  status          VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled','ongoing','completed','cancelled')),
  created_by      UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT no_time_inversion CHECK (end_time > start_time)
);

-- Index for conflict detection
CREATE INDEX IF NOT EXISTS idx_exams_date ON exams(date);
CREATE INDEX IF NOT EXISTS idx_exams_subject ON exams(subject_id);

-- ============================================================
-- CLASSROOMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS classrooms (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_number   VARCHAR(20) UNIQUE NOT NULL,
  building      VARCHAR(100),
  capacity      INTEGER NOT NULL CHECK (capacity > 0),
  has_projector BOOLEAN DEFAULT FALSE,
  is_available  BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- FACULTY–SUBJECT MAPPING (who teaches what)
-- Used to enforce "avoid subject teacher" rule in allocation
-- ============================================================
CREATE TABLE IF NOT EXISTS faculty_subjects (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  faculty_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id    UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  UNIQUE (faculty_id, subject_id)
);

-- ============================================================
-- DUTY ALLOCATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS duty_allocations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exam_id       UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  faculty_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  classroom_id  UUID REFERENCES classrooms(id),
  role          VARCHAR(30) DEFAULT 'invigilator' CHECK (role IN ('invigilator','chief_invigilator','flying_squad')),
  is_manual     BOOLEAN DEFAULT FALSE,   -- true if manually assigned by admin
  status        VARCHAR(20) DEFAULT 'assigned' CHECK (status IN ('assigned','confirmed','absent','replaced')),
  assigned_at   TIMESTAMPTZ DEFAULT NOW(),
  notified_at   TIMESTAMPTZ,
  UNIQUE (exam_id, faculty_id)
);

CREATE INDEX IF NOT EXISTS idx_duty_faculty ON duty_allocations(faculty_id);
CREATE INDEX IF NOT EXISTS idx_duty_exam ON duty_allocations(exam_id);

-- ============================================================
-- PREFERENCES TABLE
-- Faculty declare preferred exam slots within a 2-day window
-- ============================================================
CREATE TABLE IF NOT EXISTS preferences (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  faculty_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id       UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  submitted_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (faculty_id, exam_id)
);

-- ============================================================
-- SEATING PLANS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS seating_plans (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exam_id       UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  classroom_id  UUID NOT NULL REFERENCES classrooms(id),
  student_id    UUID NOT NULL REFERENCES students(id),
  seat_number   VARCHAR(10),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (exam_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_seating_exam ON seating_plans(exam_id);

-- ============================================================
-- ACTIVITY LOGS TABLE
-- For audit trail / security logging
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES users(id),
  action        VARCHAR(100) NOT NULL,
  entity        VARCHAR(50),
  entity_id     UUID,
  metadata      JSONB,
  ip_address    INET,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_user ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_created ON activity_logs(created_at DESC);

-- ============================================================
-- TRIGGER: update updated_at automatically
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_exams_updated
  BEFORE UPDATE ON exams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- VIEW: Faculty Workload Summary
-- ============================================================
CREATE OR REPLACE VIEW faculty_workload AS
SELECT
  u.id,
  u.name,
  u.email,
  u.designation,
  u.department,
  COUNT(da.id) AS total_duties,
  COUNT(da.id) FILTER (WHERE e.date >= CURRENT_DATE) AS upcoming_duties
FROM users u
LEFT JOIN duty_allocations da ON da.faculty_id = u.id
LEFT JOIN exams e ON e.id = da.exam_id
WHERE u.role = 'faculty'
GROUP BY u.id, u.name, u.email, u.designation, u.department;

-- ============================================================
-- VIEW: Exam Summary with Subject & Student Count
-- ============================================================
CREATE OR REPLACE VIEW exam_summary AS
SELECT
  e.id,
  e.date,
  e.start_time,
  e.end_time,
  e.status,
  e.student_count,
  e.required_invigilators,
  e.department,
  e.year,
  e.semester,
  s.code AS subject_code,
  s.name AS subject_name,
  COUNT(da.id) AS allocated_invigilators
FROM exams e
JOIN subjects s ON s.id = e.subject_id
LEFT JOIN duty_allocations da ON da.exam_id = e.id
GROUP BY e.id, s.code, s.name;
