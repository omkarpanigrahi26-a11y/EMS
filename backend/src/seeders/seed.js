/**
 * EMS Database Seed Script
 * ========================
 * Populates the database with realistic dummy data for demonstration.
 *
 * Run:  node src/seeders/seed.js
 */

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Bootstrap — ensure DB exists, then load models
const ensureDatabaseExists = require('../config/initDb');

async function seed() {
  await ensureDatabaseExists();

  const db = require('../models');
  await db.sequelize.sync({ alter: true });

  console.log('\n🌱 Seeding database...\n');

  // ──────────────────────────────────────────────
  // 1. USERS (admin, coordinators, faculty)
  // ──────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('password123', 10);

  const users = [
    // Admin
    { id: uuidv4(), name: 'Dr. Rajesh Kumar',      email: 'admin@mitadt.edu.in',       password_hash: passwordHash, role: 'admin',       designation: null,         department: 'Administration',    is_active: true },
    // Coordinators
    { id: uuidv4(), name: 'Prof. Sneha Patil',      email: 'coordinator@mitadt.edu.in', password_hash: passwordHash, role: 'coordinator', designation: 'associate',   department: 'Computer Science',  is_active: true },
    { id: uuidv4(), name: 'Prof. Anil Deshmukh',    email: 'coordinator2@mitadt.edu.in',password_hash: passwordHash, role: 'coordinator', designation: 'professor',   department: 'Electronics',       is_active: true },
    // Faculty
    { id: uuidv4(), name: 'Dr. Meena Sharma',       email: 'meena.sharma@mitadt.edu.in',    password_hash: passwordHash, role: 'faculty', designation: 'professor',   department: 'Computer Science',  is_active: true },
    { id: uuidv4(), name: 'Prof. Vikram Joshi',     email: 'vikram.joshi@mitadt.edu.in',    password_hash: passwordHash, role: 'faculty', designation: 'associate',   department: 'Computer Science',  is_active: true },
    { id: uuidv4(), name: 'Dr. Priya Kulkarni',     email: 'priya.kulkarni@mitadt.edu.in',  password_hash: passwordHash, role: 'faculty', designation: 'professor',   department: 'Information Technology', is_active: true },
    { id: uuidv4(), name: 'Prof. Suresh Reddy',     email: 'suresh.reddy@mitadt.edu.in',    password_hash: passwordHash, role: 'faculty', designation: 'assistant',   department: 'Electronics',       is_active: true },
    { id: uuidv4(), name: 'Dr. Anita Gupta',        email: 'anita.gupta@mitadt.edu.in',     password_hash: passwordHash, role: 'faculty', designation: 'associate',   department: 'Mathematics',       is_active: true },
    { id: uuidv4(), name: 'Prof. Rahul More',       email: 'rahul.more@mitadt.edu.in',      password_hash: passwordHash, role: 'faculty', designation: 'assistant',   department: 'Computer Science',  is_active: true },
    { id: uuidv4(), name: 'Dr. Kavita Bhosale',     email: 'kavita.bhosale@mitadt.edu.in',  password_hash: passwordHash, role: 'faculty', designation: 'professor',   department: 'Electronics',       is_active: true },
    { id: uuidv4(), name: 'Prof. Deepak Shinde',    email: 'deepak.shinde@mitadt.edu.in',   password_hash: passwordHash, role: 'faculty', designation: 'assistant',   department: 'Information Technology', is_active: true },
    { id: uuidv4(), name: 'Dr. Shruti Deshpande',   email: 'shruti.deshpande@mitadt.edu.in',password_hash: passwordHash, role: 'faculty', designation: 'associate',   department: 'Computer Science',  is_active: true },
    { id: uuidv4(), name: 'Prof. Manish Pawar',     email: 'manish.pawar@mitadt.edu.in',    password_hash: passwordHash, role: 'faculty', designation: 'assistant',   department: 'Mathematics',       is_active: true },
  ];

  await db.User.bulkCreate(users, { ignoreDuplicates: true });
  console.log(`✅  ${users.length} users created`);

  // Keep references
  const admin        = users[0];
  const coordinator1 = users[1];
  const faculty      = users.filter(u => u.role === 'faculty');

  // ──────────────────────────────────────────────
  // 2. SUBJECTS
  // ──────────────────────────────────────────────
  const subjects = [
    { id: uuidv4(), code: 'CS301',  name: 'Data Structures & Algorithms',      department: 'Computer Science',        year: 2, semester: 3 },
    { id: uuidv4(), code: 'CS302',  name: 'Database Management Systems',       department: 'Computer Science',        year: 2, semester: 3 },
    { id: uuidv4(), code: 'CS401',  name: 'Operating Systems',                 department: 'Computer Science',        year: 2, semester: 4 },
    { id: uuidv4(), code: 'CS501',  name: 'Machine Learning',                  department: 'Computer Science',        year: 3, semester: 5 },
    { id: uuidv4(), code: 'CS502',  name: 'Computer Networks',                 department: 'Computer Science',        year: 3, semester: 5 },
    { id: uuidv4(), code: 'IT301',  name: 'Web Technologies',                  department: 'Information Technology',   year: 2, semester: 3 },
    { id: uuidv4(), code: 'IT401',  name: 'Cloud Computing',                   department: 'Information Technology',   year: 2, semester: 4 },
    { id: uuidv4(), code: 'EC301',  name: 'Digital Signal Processing',         department: 'Electronics',             year: 2, semester: 3 },
    { id: uuidv4(), code: 'EC401',  name: 'VLSI Design',                       department: 'Electronics',             year: 2, semester: 4 },
    { id: uuidv4(), code: 'MA201',  name: 'Engineering Mathematics III',       department: 'Mathematics',             year: 2, semester: 3 },
    { id: uuidv4(), code: 'MA301',  name: 'Probability & Statistics',          department: 'Mathematics',             year: 2, semester: 4 },
    { id: uuidv4(), code: 'CS601',  name: 'Artificial Intelligence',           department: 'Computer Science',        year: 3, semester: 6 },
  ];

  await db.Subject.bulkCreate(subjects, { ignoreDuplicates: true });
  console.log(`✅  ${subjects.length} subjects created`);

  // ──────────────────────────────────────────────
  // 3. CLASSROOMS
  // ──────────────────────────────────────────────
  const classrooms = [
    { id: uuidv4(), raw_code: 'A-101', block: 'A', block_name: 'Academic Block A', floor: 1, room_number: 1,  capacity: 60,  has_projector: true,  is_available: true },
    { id: uuidv4(), raw_code: 'A-102', block: 'A', block_name: 'Academic Block A', floor: 1, room_number: 2,  capacity: 60,  has_projector: true,  is_available: true },
    { id: uuidv4(), raw_code: 'A-201', block: 'A', block_name: 'Academic Block A', floor: 2, room_number: 1,  capacity: 40,  has_projector: false, is_available: true },
    { id: uuidv4(), raw_code: 'A-202', block: 'A', block_name: 'Academic Block A', floor: 2, room_number: 2,  capacity: 40,  has_projector: true,  is_available: true },
    { id: uuidv4(), raw_code: 'B-101', block: 'B', block_name: 'Academic Block B', floor: 1, room_number: 1,  capacity: 80,  has_projector: true,  is_available: true },
    { id: uuidv4(), raw_code: 'B-102', block: 'B', block_name: 'Academic Block B', floor: 1, room_number: 2,  capacity: 80,  has_projector: true,  is_available: true },
    { id: uuidv4(), raw_code: 'B-201', block: 'B', block_name: 'Academic Block B', floor: 2, room_number: 1,  capacity: 50,  has_projector: false, is_available: true },
    { id: uuidv4(), raw_code: 'C-101', block: 'C', block_name: 'Academic Block C', floor: 1, room_number: 1,  capacity: 100, has_projector: true,  is_available: true },
    { id: uuidv4(), raw_code: 'C-102', block: 'C', block_name: 'Academic Block C', floor: 1, room_number: 1,  capacity: 100, has_projector: true,  is_available: true },
    { id: uuidv4(), raw_code: 'C-201', block: 'C', block_name: 'Academic Block C', floor: 2, room_number: 1,  capacity: 35,  has_projector: false, is_available: false },
  ];

  await db.Classroom.bulkCreate(classrooms, { ignoreDuplicates: true });
  console.log(`✅  ${classrooms.length} classrooms created`);

  // ──────────────────────────────────────────────
  // 4. STUDENTS  (roughly 10-15 per subject)
  // ──────────────────────────────────────────────
  const firstNames = ['Aarav','Aditi','Arjun','Diya','Ishan','Kavya','Kunal','Manasi','Neha','Omkar','Pooja','Riya','Rohan','Sanika','Tanay','Varun','Yash','Zara','Aditya','Prachi','Siddharth','Ananya','Harsh','Shreya','Mihir','Sakshi','Pranav','Rhea','Dev','Gauri'];
  const lastNames  = ['Patil','Deshmukh','Kulkarni','Joshi','Sharma','Gupta','More','Pawar','Shinde','Bhosale','Reddy','Deshpande','Chavan','Jadhav','Gaikwad','Kale','Nair','Patel','Mehta','Rao'];

  const students = [];
  let rollCounter = 1;

  for (const subj of subjects) {
    const count = 10 + Math.floor(Math.random() * 6);           // 10–15 students per subject
    for (let i = 0; i < count; i++) {
      const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
      const ln = lastNames[Math.floor(Math.random() * lastNames.length)];
      const roll = `MIT${String(subj.year)}${subj.code.slice(0, 2)}${String(rollCounter++).padStart(4, '0')}`;
      students.push({
        id:           uuidv4(),
        roll_number:  roll,
        name:         `${fn} ${ln}`,
        email:        `${fn.toLowerCase()}.${ln.toLowerCase()}${rollCounter}@mitadt.edu.in`,
        subject_code: subj.code,
        department:   subj.department,
        year:         subj.year,
        semester:     subj.semester
      });
    }
  }

  await db.Student.bulkCreate(students, { ignoreDuplicates: true });
  console.log(`✅  ${students.length} students created`);

  // ──────────────────────────────────────────────
  // 5. EXAMS  (one exam per subject, spread across upcoming week)
  // ──────────────────────────────────────────────
  const today = new Date();
  const exams = subjects.map((subj, idx) => {
    const examDate = new Date(today);
    examDate.setDate(today.getDate() + idx + 1);               // stagger one per day
    const dateStr = examDate.toISOString().split('T')[0];       // YYYY-MM-DD

    const studentCount = students.filter(s => s.subject_code === subj.code).length;

    return {
      id:            uuidv4(),
      subject_id:    subj.id,
      date:          dateStr,
      start_time:    idx % 2 === 0 ? '09:00:00' : '14:00:00',
      end_time:      idx % 2 === 0 ? '12:00:00' : '17:00:00',
      department:    subj.department,
      year:          subj.year,
      semester:      subj.semester,
      student_count: studentCount,
      status:        idx < 2 ? 'completed' : (idx < 4 ? 'ongoing' : 'scheduled'),
      created_by:    admin.id
    };
  });

  await db.Exam.bulkCreate(exams, { ignoreDuplicates: true });
  console.log(`✅  ${exams.length} exams created`);

  // ──────────────────────────────────────────────
  // 6. DUTY ALLOCATIONS  (2 faculty per exam)
  // ──────────────────────────────────────────────
  const allocations = [];
  for (let i = 0; i < exams.length; i++) {
    const exam = exams[i];
    // Pick 2 different faculty, rotating through the list
    const f1 = faculty[i % faculty.length];
    const f2 = faculty[(i + 1) % faculty.length];
    const room = classrooms[i % classrooms.length];

    allocations.push({
      id:           uuidv4(),
      exam_id:      exam.id,
      faculty_id:   f1.id,
      classroom_id: room.id,
      role:         'invigilator',
      is_manual:    false,
      status:       exam.status === 'completed' ? 'confirmed' : 'assigned',
      notified_at:  new Date()
    });
    allocations.push({
      id:           uuidv4(),
      exam_id:      exam.id,
      faculty_id:   f2.id,
      classroom_id: room.id,
      role:         i % 3 === 0 ? 'chief_invigilator' : 'invigilator',
      is_manual:    i % 4 === 0,
      status:       exam.status === 'completed' ? 'confirmed' : 'assigned',
      notified_at:  new Date()
    });
  }

  await db.DutyAllocation.bulkCreate(allocations, { ignoreDuplicates: true });
  console.log(`✅  ${allocations.length} duty allocations created`);

  // ──────────────────────────────────────────────
  // 7. PREFERENCES (some faculty volunteering)
  // ──────────────────────────────────────────────
  const preferences = [];
  for (let i = 0; i < 8; i++) {
    const f = faculty[i % faculty.length];
    const e = exams[(i + 3) % exams.length];
    preferences.push({
      id:         uuidv4(),
      faculty_id: f.id,
      exam_id:    e.id
    });
  }

  await db.Preference.bulkCreate(preferences, { ignoreDuplicates: true });
  console.log(`✅  ${preferences.length} preferences created`);

  // ──────────────────────────────────────────────
  // 8. SEATING PLANS (for completed / ongoing exams)
  // ──────────────────────────────────────────────
  const seatingPlans = [];
  const seatedExams = exams.filter(e => e.status === 'completed' || e.status === 'ongoing');

  for (const exam of seatedExams) {
    const examStudents = students.filter(s => {
      const subj = subjects.find(sub => sub.id === exam.subject_id);
      return subj && s.subject_code === subj.code;
    });
    const room = classrooms[0]; // assign to first room for simplicity
    let seatNum = 1;
    for (const stu of examStudents) {
      seatingPlans.push({
        id:           uuidv4(),
        exam_id:      exam.id,
        classroom_id: room.id,
        student_id:   stu.id,
        seat_number:  `${room.raw_code}-${String(seatNum++).padStart(3, '0')}`
      });
    }
  }

  if (seatingPlans.length > 0) {
    await db.SeatingPlan.bulkCreate(seatingPlans, { ignoreDuplicates: true });
  }
  console.log(`✅  ${seatingPlans.length} seating plan entries created`);

  // ──────────────────────────────────────────────
  // 9. ACTIVITY LOGS
  // ──────────────────────────────────────────────
  const logs = [
    { id: uuidv4(), user_id: admin.id,        action: 'LOGIN',             entity: 'users',       entity_id: admin.id,        metadata: { ip: '192.168.1.10' } },
    { id: uuidv4(), user_id: admin.id,        action: 'CREATE_EXAM',       entity: 'exams',       entity_id: exams[0].id,     metadata: { subject: 'CS301' } },
    { id: uuidv4(), user_id: coordinator1.id, action: 'AUTO_ALLOCATION',   entity: 'duty_allocations', entity_id: null,       metadata: { count: allocations.length } },
    { id: uuidv4(), user_id: admin.id,        action: 'GENERATE_SEATING',  entity: 'seating_plans',    entity_id: exams[0].id, metadata: { rooms: 1, students: 15 } },
    { id: uuidv4(), user_id: coordinator1.id, action: 'UPLOAD_STUDENTS',   entity: 'students',    entity_id: null,            metadata: { count: students.length, source: 'CSV' } },
    { id: uuidv4(), user_id: admin.id,        action: 'UPDATE_CLASSROOM',  entity: 'classrooms',  entity_id: classrooms[0].id,metadata: { field: 'capacity', old: 50, new: 60 } },
  ];

  await db.ActivityLog.bulkCreate(logs, { ignoreDuplicates: true });
  console.log(`✅  ${logs.length} activity logs created`);

  // ──────────────────────────────────────────────
  // Summary
  // ──────────────────────────────────────────────
  console.log('\n════════════════════════════════════════');
  console.log('  🎉  Seeding complete!');
  console.log('════════════════════════════════════════');
  console.log(`  Users           : ${users.length}`);
  console.log(`  Subjects        : ${subjects.length}`);
  console.log(`  Classrooms      : ${classrooms.length}`);
  console.log(`  Students        : ${students.length}`);
  console.log(`  Exams           : ${exams.length}`);
  console.log(`  Duty Allocations: ${allocations.length}`);
  console.log(`  Preferences     : ${preferences.length}`);
  console.log(`  Seating Plans   : ${seatingPlans.length}`);
  console.log(`  Activity Logs   : ${logs.length}`);
  console.log('════════════════════════════════════════');
  console.log('\n  Login credentials (all roles):');
  console.log('  📧 Admin:       admin@mitadt.edu.in');
  console.log('  📧 Coordinator: coordinator@mitadt.edu.in');
  console.log('  📧 Faculty:     meena.sharma@mitadt.edu.in');
  console.log('  🔑 Password:    password123');
  console.log('════════════════════════════════════════\n');

  await db.sequelize.close();
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
