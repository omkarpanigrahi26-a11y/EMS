-- ============================================================
-- EMS — MIT ADT University, School of Computing
-- MySQL 8.0+ Schema
-- ============================================================

-- ============================================================
-- USERS TABLE
-- Roles: admin | coordinator | faculty
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id            VARCHAR(36) PRIMARY KEY,
  name          VARCHAR(150) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          ENUM('admin', 'coordinator', 'faculty') NOT NULL,
  designation   ENUM('assistant', 'associate', 'professor') NULL,
  department    VARCHAR(100),
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- SUBJECTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS subjects (
  id            VARCHAR(36) PRIMARY KEY,
  code          VARCHAR(20) UNIQUE NOT NULL,
  name          VARCHAR(150) NOT NULL,
  department    VARCHAR(100),
  year          INT CHECK (year BETWEEN 1 AND 4),
  semester      INT CHECK (semester BETWEEN 1 AND 8),
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- STUDENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS students (
  id            VARCHAR(36) PRIMARY KEY,
  roll_number   VARCHAR(20) UNIQUE NOT NULL,
  name          VARCHAR(150) NOT NULL,
  email         VARCHAR(150),
  subject_code  VARCHAR(20),
  department    VARCHAR(100),
  year          INT CHECK (year BETWEEN 1 AND 4),
  semester      INT CHECK (semester BETWEEN 1 AND 8),
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_code) REFERENCES subjects(code) ON DELETE SET NULL
);

-- ============================================================
-- EXAMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS exams (
  id              VARCHAR(36) PRIMARY KEY,
  subject_id      VARCHAR(36) NOT NULL,
  date            DATE NOT NULL,
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  department      VARCHAR(100),
  year            INT,
  semester        INT,
  student_count   INT DEFAULT 0,
  required_invigilators INT AS (CEIL(student_count / 35)) STORED,
  status          ENUM('scheduled', 'ongoing', 'completed', 'cancelled') DEFAULT 'scheduled',
  created_by      VARCHAR(36),
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT no_time_inversion CHECK (end_time > start_time),
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_exams_date ON exams(date);
CREATE INDEX idx_exams_subject ON exams(subject_id);

-- ============================================================
-- CLASSROOMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS classrooms (
  id            VARCHAR(36) PRIMARY KEY,
  room_number   VARCHAR(20) UNIQUE NOT NULL,
  building      VARCHAR(100),
  capacity      INT NOT NULL CHECK (capacity > 0),
  has_projector BOOLEAN DEFAULT FALSE,
  is_available  BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- FACULTY–SUBJECT MAPPING
-- ============================================================
CREATE TABLE IF NOT EXISTS faculty_subjects (
  id            VARCHAR(36) PRIMARY KEY,
  faculty_id    VARCHAR(36) NOT NULL,
  subject_id    VARCHAR(36) NOT NULL,
  UNIQUE (faculty_id, subject_id),
  FOREIGN KEY (faculty_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);

-- ============================================================
-- DUTY ALLOCATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS duty_allocations (
  id            VARCHAR(36) PRIMARY KEY,
  exam_id       VARCHAR(36) NOT NULL,
  faculty_id    VARCHAR(36) NOT NULL,
  classroom_id  VARCHAR(36),
  role          ENUM('invigilator', 'chief_invigilator', 'flying_squad') DEFAULT 'invigilator',
  is_manual     BOOLEAN DEFAULT FALSE,
  status        ENUM('assigned', 'confirmed', 'absent', 'replaced') DEFAULT 'assigned',
  assigned_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notified_at   TIMESTAMP NULL,
  UNIQUE (exam_id, faculty_id),
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (faculty_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE SET NULL
);

CREATE INDEX idx_duty_faculty ON duty_allocations(faculty_id);
CREATE INDEX idx_duty_exam ON duty_allocations(exam_id);

-- ============================================================
-- PREFERENCES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS preferences (
  id            VARCHAR(36) PRIMARY KEY,
  faculty_id    VARCHAR(36) NOT NULL,
  exam_id       VARCHAR(36) NOT NULL,
  submitted_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (faculty_id, exam_id),
  FOREIGN KEY (faculty_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

-- ============================================================
-- SEATING PLANS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS seating_plans (
  id            VARCHAR(36) PRIMARY KEY,
  exam_id       VARCHAR(36) NOT NULL,
  classroom_id  VARCHAR(36) NOT NULL,
  student_id    VARCHAR(36) NOT NULL,
  seat_number   VARCHAR(10),
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (exam_id, student_id),
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (classroom_id) REFERENCES classrooms(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX idx_seating_exam ON seating_plans(exam_id);

-- ============================================================
-- ACTIVITY LOGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id            VARCHAR(36) PRIMARY KEY,
  user_id       VARCHAR(36),
  action        VARCHAR(100) NOT NULL,
  entity        VARCHAR(50),
  entity_id     VARCHAR(36),
  metadata      JSON,
  ip_address    VARCHAR(45),
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- VIEWS
-- ============================================================

CREATE OR REPLACE VIEW faculty_workload AS
SELECT
  u.id,
  u.name,
  u.email,
  u.designation,
  u.department,
  COUNT(da.id) AS total_duties,
  SUM(CASE WHEN e.date >= CURRENT_DATE THEN 1 ELSE 0 END) AS upcoming_duties
FROM users u
LEFT JOIN duty_allocations da ON da.faculty_id = u.id
LEFT JOIN exams e ON e.id = da.exam_id
WHERE u.role = 'faculty'
GROUP BY u.id, u.name, u.email, u.designation, u.department;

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
GROUP BY e.id, e.date, e.start_time, e.end_time, e.status, e.student_count, e.required_invigilators, e.department, e.year, e.semester, s.code, s.name;
