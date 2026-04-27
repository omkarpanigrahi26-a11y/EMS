-- ============================================================
-- EMS Seed Data — MIT ADT University
-- ============================================================

-- NOTE: passwords are bcrypt hash of 'Password@123'
INSERT INTO users (id, name, email, password_hash, role, designation, department) VALUES
  ('11111111-0000-0000-0000-000000000001', 'Admin User',         'admin@mitadt.edu',   '$2b$10$X9e7Y3Kz2NkQpPoL1mBqOOjkxMWOFi8U3g5T9sLwXdVbGnAhCRvLy', 'admin',       NULL,        'Administration'),
  ('11111111-0000-0000-0000-000000000002', 'Dr. Ramesh Patil',   'ramesh@mitadt.edu',  '$2b$10$X9e7Y3Kz2NkQpPoL1mBqOOjkxMWOFi8U3g5T9sLwXdVbGnAhCRvLy', 'coordinator', 'professor',  'Computer Science'),
  ('11111111-0000-0000-0000-000000000003', 'Prof. Anita Sharma', 'anita@mitadt.edu',   '$2b$10$X9e7Y3Kz2NkQpPoL1mBqOOjkxMWOFi8U3g5T9sLwXdVbGnAhCRvLy', 'faculty',     'assistant',  'Computer Science'),
  ('11111111-0000-0000-0000-000000000004', 'Prof. Vijay Kulkarni','vijay@mitadt.edu',  '$2b$10$X9e7Y3Kz2NkQpPoL1mBqOOjkxMWOFi8U3g5T9sLwXdVbGnAhCRvLy', 'faculty',     'associate',  'Information Technology'),
  ('11111111-0000-0000-0000-000000000005', 'Dr. Priya Desai',    'priya@mitadt.edu',   '$2b$10$X9e7Y3Kz2NkQpPoL1mBqOOjkxMWOFi8U3g5T9sLwXdVbGnAhCRvLy', 'faculty',     'professor',  'Computer Science'),
  ('11111111-0000-0000-0000-000000000006', 'Prof. Suresh Joshi', 'suresh@mitadt.edu',  '$2b$10$X9e7Y3Kz2NkQpPoL1mBqOOjkxMWOFi8U3g5T9sLwXdVbGnAhCRvLy', 'faculty',     'assistant',  'Information Technology'),
  ('11111111-0000-0000-0000-000000000007', 'Prof. Meera Nair',   'meera@mitadt.edu',   '$2b$10$X9e7Y3Kz2NkQpPoL1mBqOOjkxMWOFi8U3g5T9sLwXdVbGnAhCRvLy', 'faculty',     'assistant',  'Computer Science'),
  ('11111111-0000-0000-0000-000000000008', 'Dr. Arun Mehta',     'arun@mitadt.edu',    '$2b$10$X9e7Y3Kz2NkQpPoL1mBqOOjkxMWOFi8U3g5T9sLwXdVbGnAhCRvLy', 'faculty',     'associate',  'Computer Science');

-- Subjects
INSERT INTO subjects (id, code, name, department, year, semester) VALUES
  ('22222222-0000-0000-0000-000000000001', 'CS301', 'Data Structures & Algorithms', 'Computer Science', 3, 5),
  ('22222222-0000-0000-0000-000000000002', 'CS302', 'Database Management Systems',  'Computer Science', 3, 5),
  ('22222222-0000-0000-0000-000000000003', 'CS303', 'Computer Networks',            'Computer Science', 3, 5),
  ('22222222-0000-0000-0000-000000000004', 'CS401', 'Machine Learning',             'Computer Science', 4, 7),
  ('22222222-0000-0000-0000-000000000005', 'IT301', 'Web Technologies',             'Information Technology', 3, 5),
  ('22222222-0000-0000-0000-000000000006', 'IT302', 'Software Engineering',         'Information Technology', 3, 5);

-- Faculty–Subject mapping (who teaches what)
INSERT INTO faculty_subjects (faculty_id, subject_id) VALUES
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000001'),
  ('11111111-0000-0000-0000-000000000005', '22222222-0000-0000-0000-000000000002'),
  ('11111111-0000-0000-0000-000000000008', '22222222-0000-0000-0000-000000000003'),
  ('11111111-0000-0000-0000-000000000004', '22222222-0000-0000-0000-000000000005'),
  ('11111111-0000-0000-0000-000000000006', '22222222-0000-0000-0000-000000000006');

-- Students (sample set — production would be CSV uploaded)
INSERT INTO students (roll_number, name, email, subject_code, department, year, semester) VALUES
  ('CS21001', 'Aarav Shah',       'aarav@student.mitadt.edu',   'CS301', 'Computer Science',      3, 5),
  ('CS21002', 'Sneha Patil',      'sneha@student.mitadt.edu',   'CS301', 'Computer Science',      3, 5),
  ('CS21003', 'Rohan Verma',      'rohan@student.mitadt.edu',   'CS302', 'Computer Science',      3, 5),
  ('CS21004', 'Kavya Iyer',       'kavya@student.mitadt.edu',   'CS302', 'Computer Science',      3, 5),
  ('CS21005', 'Arjun Nair',       'arjun@student.mitadt.edu',   'CS303', 'Computer Science',      3, 5),
  ('IT21001', 'Prachi Joshi',     'prachi@student.mitadt.edu',  'IT301', 'Information Technology', 3, 5),
  ('IT21002', 'Nikhil Desai',     'nikhil@student.mitadt.edu',  'IT302', 'Information Technology', 3, 5),
  ('CS22001', 'Tanvi Kulkarni',   'tanvi@student.mitadt.edu',   'CS401', 'Computer Science',      4, 7);

-- Classrooms
INSERT INTO classrooms (id, room_number, building, capacity, has_projector) VALUES
  ('33333333-0000-0000-0000-000000000001', 'A-101', 'Block A', 60, TRUE),
  ('33333333-0000-0000-0000-000000000002', 'A-102', 'Block A', 60, FALSE),
  ('33333333-0000-0000-0000-000000000003', 'B-201', 'Block B', 80, TRUE),
  ('33333333-0000-0000-0000-000000000004', 'B-202', 'Block B', 80, FALSE),
  ('33333333-0000-0000-0000-000000000005', 'C-301', 'Block C', 120, TRUE),
  ('33333333-0000-0000-0000-000000000006', 'C-302', 'Block C', 120, FALSE);

-- Exams
INSERT INTO exams (id, subject_id, date, start_time, end_time, department, year, semester, student_count, status, created_by) VALUES
  ('44444444-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001', '2026-04-10', '09:00', '12:00', 'Computer Science', 3, 5, 70,  'scheduled', '11111111-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000002', '2026-04-11', '09:00', '12:00', 'Computer Science', 3, 5, 68,  'scheduled', '11111111-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000003', '2026-04-12', '09:00', '12:00', 'Computer Science', 3, 5, 65,  'scheduled', '11111111-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000004', '22222222-0000-0000-0000-000000000004', '2026-04-14', '14:00', '17:00', 'Computer Science', 4, 7, 55,  'scheduled', '11111111-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000005', '22222222-0000-0000-0000-000000000005', '2026-04-10', '14:00', '17:00', 'Information Technology', 3, 5, 72, 'scheduled', '11111111-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000006', '22222222-0000-0000-0000-000000000006', '2026-04-11', '14:00', '17:00', 'Information Technology', 3, 5, 60, 'scheduled', '11111111-0000-0000-0000-000000000001');
