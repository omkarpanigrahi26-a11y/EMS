-- ═══════════════════════════════════════════════════════════════════════
-- SMART EXAM MANAGEMENT SYSTEM — Schema Alterations
-- Run these in your MySQL/Supabase SQL editor ONLY if you are NOT using
-- Sequelize sync (sync handles these via model definitions).
-- Safe to run repeatedly: each statement uses IF NOT EXISTS / MODIFY.
-- ═══════════════════════════════════════════════════════════════════════

-- ── 1. CLASSROOMS TABLE ────────────────────────────────────────────────
-- csv_sequence: integer derived from the row position in the uploaded CSV.
-- Allocation MUST happen in ascending csv_sequence order.
ALTER TABLE classrooms
  ADD COLUMN IF NOT EXISTS csv_sequence INT NULL COMMENT 'Row index from CSV upload; drives strict fill order';

-- Index for fast ORDER BY csv_sequence ASC queries
CREATE INDEX IF NOT EXISTS idx_classrooms_csv_seq ON classrooms (csv_sequence ASC);

-- ── 2. STUDENTS TABLE ─────────────────────────────────────────────────
-- csv_sequence: row position in the student CSV; students are seated
-- in this exact order within their subject group.
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS csv_sequence INT NULL COMMENT 'Row index from CSV; drives seating order within subject group';

CREATE INDEX IF NOT EXISTS idx_students_csv_seq ON students (csv_sequence ASC);

-- ── 3. USERS (FACULTY) TABLE ──────────────────────────────────────────
-- designation: enforced enum for the 3-tier hierarchy.
-- standard_duty_count: incremented each time a faculty is assigned in Pass 1.
-- buffer_duties: decremented each time a faculty fills a slot in Pass 2.
--   Resets to 4 at the start of each new exam cycle.
ALTER TABLE users
  MODIFY COLUMN designation ENUM('assistant','associate','professor') NULL
    COMMENT 'Hierarchy: associate > assistant > professor (duty load descending)';

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS standard_duty_count INT NOT NULL DEFAULT 0
    COMMENT 'Pass 1 counter. Checked against QUOTA before assigning.',
  ADD COLUMN IF NOT EXISTS buffer_duties INT NOT NULL DEFAULT 4
    COMMENT 'Emergency reserve. Decremented in Pass 2. Never below 0.',
  ADD COLUMN IF NOT EXISTS duty_count INT NOT NULL DEFAULT 0
    COMMENT 'Lifetime total (Pass 1 + Pass 2 combined).';

-- ── 4. DUTY_ALLOCATIONS TABLE ─────────────────────────────────────────
-- classroom_id: the SPECIFIC room this faculty covers (links to classrooms.id).
-- role_type:    Primary Invigilator vs Reliever.
-- is_buffer_assignment: TRUE when the assignment came from Pass 2 buffer pool.
ALTER TABLE duty_allocations
  ADD COLUMN IF NOT EXISTS role_type ENUM('Primary Invigilator','Reliever') NOT NULL DEFAULT 'Primary Invigilator'
    COMMENT 'Primary = room-level invigilator; Reliever = floating 1-per-6-rooms',
  ADD COLUMN IF NOT EXISTS is_buffer_assignment TINYINT(1) NOT NULL DEFAULT 0
    COMMENT '1 = assigned via Pass 2 buffer pool; buffer_duties was decremented';

-- Ensure classroom_id is present (may already exist)
ALTER TABLE duty_allocations
  ADD COLUMN IF NOT EXISTS classroom_id VARCHAR(36) NULL
    COMMENT 'FK to classrooms.id — the exact room this invigilator covers';

-- ── 5. PREFERENCES TABLE ─────────────────────────────────────────────
-- reason: faculty must explain why they want this exam.
-- status: coordinator decision gate before engine runs.
-- reviewed_by: audit trail — which coordinator approved/rejected.
ALTER TABLE preferences
  ADD COLUMN IF NOT EXISTS reason TEXT NULL
    COMMENT 'Mandatory justification from faculty (e.g. "I teach this subject")',
  ADD COLUMN IF NOT EXISTS status ENUM('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending'
    COMMENT 'Coordinator decision. Approved = engine assigns this faculty first.',
  ADD COLUMN IF NOT EXISTS reviewed_by VARCHAR(36) NULL
    COMMENT 'FK to users.id of coordinator who approved/rejected';

-- ── VERIFICATION QUERIES ──────────────────────────────────────────────
-- Run these to confirm the schema is correct:
-- SHOW COLUMNS FROM classrooms;
-- SHOW COLUMNS FROM students;
-- SHOW COLUMNS FROM users;
-- SHOW COLUMNS FROM duty_allocations;
-- SHOW COLUMNS FROM preferences;
