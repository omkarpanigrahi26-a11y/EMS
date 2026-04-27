const mockData = {
  user: {
    id: '11111111-0000-0000-0000-000000000001',
    name: 'Admin User',
    email: 'admin@e',
    role: 'admin',
    department: 'Administration',
    designation: 'admin'
  },
  facultyUser: {
    id: '11111111-0000-0000-0000-000000000002',
    name: 'Dr. Ramesh Patil',
    email: 'faculty@mitadt.edu',
    role: 'faculty',
    department: 'Computer Science',
    designation: 'professor'
  },
  schedules: [
    { id: '1', subject_code: 'CS301', subjects: { name: 'Data Structures' }, date: '2026-04-10', start_time: '09:00:00', end_time: '12:00:00', student_count: 70, status: 'scheduled' },
    { id: '2', subject_code: 'IT302', subjects: { name: 'Software Eng' }, date: '2026-04-12', start_time: '14:00:00', end_time: '17:00:00', student_count: 55, status: 'scheduled' },
    { id: '3', subject_code: 'CS302', subjects: { name: 'DBMS' }, date: '2026-04-14', start_time: '09:00:00', end_time: '12:00:00', student_count: 70, status: 'scheduled' },
    { id: '4', subject_code: 'CS101', subjects: { name: 'Programming in C' }, date: '2026-04-10', start_time: '14:00:00', end_time: '17:00:00', student_count: 85, status: 'scheduled' },
    { id: '5', subject_code: 'CS401', subjects: { name: 'Artificial Intelligence' }, date: '2026-04-15', start_time: '09:00:00', end_time: '12:00:00', student_count: 40, status: 'scheduled' }
  ],
  allocations: [
    { id: '1', users: { name: 'Dr. Ramesh Patil' }, exams: { subject_code: 'CS301', date: '2026-04-10', start_time: '09:00:00', end_time: '12:00:00' }, room_number: 'S-102', status: 'confirmed' },
    { id: '2', users: { name: 'Dr. Sunita K.' }, exams: { subject_code: 'IT302', date: '2026-04-12', start_time: '14:00:00', end_time: '17:00:00' }, room_number: 'N-205', status: 'pending' },
    { id: '3', users: { name: 'Prof. Amit Shah' }, exams: { subject_code: 'CS101', date: '2026-04-10', start_time: '14:00:00', end_time: '17:00:00' }, room_number: 'J-101', status: 'confirmed' }
  ]
};

module.exports = mockData;
