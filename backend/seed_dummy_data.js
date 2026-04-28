const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./src/models');

async function seedDummyData() {
  console.log('🌱 Adding extensive dummy data...');
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Add 50 Faculty
  const departments = ['Computer Science', 'Information Technology', 'Electronics', 'Mathematics', 'Mechanical', 'Civil', 'Physics'];
  const designations = ['assistant', 'associate', 'professor'];
  const facultyToAdd = [];

  for (let i = 1; i <= 50; i++) {
    const dept = departments[i % departments.length];
    const desig = designations[i % designations.length];
    facultyToAdd.push({
      id: uuidv4(),
      name: `Faculty Member ${i}`,
      email: `faculty${i}@mitadt.edu.in`,
      password_hash: passwordHash,
      role: 'faculty',
      designation: desig,
      department: dept,
      is_active: true,
      buffer_duties: 4,
      buffer_credits: 0
    });
  }

  await db.User.bulkCreate(facultyToAdd, { ignoreDuplicates: true });
  console.log(`✅ Added ${facultyToAdd.length} faculty members`);

  // 2. Add 500 Students
  const subjects = await db.Subject.findAll();
  if (subjects.length === 0) {
    console.error('❌ No subjects found. Run main seed first.');
    return;
  }

  const studentsToAdd = [];
  const firstNames = ['Aarav','Aditi','Arjun','Diya','Ishan','Kavya','Kunal','Manasi','Neha','Omkar','Pooja','Riya','Rohan','Sanika','Tanay','Varun','Yash','Zara','Aditya','Prachi','Siddharth','Ananya','Harsh','Shreya','Mihir','Sakshi','Pranav','Rhea','Dev','Gauri'];
  const lastNames  = ['Patil','Deshmukh','Kulkarni','Joshi','Sharma','Gupta','More','Pawar','Shinde','Bhosale','Reddy','Deshpande','Chavan','Jadhav','Gaikwad','Kale','Nair','Patel','Mehta','Rao'];

  for (let i = 1; i <= 500; i++) {
    const subj = subjects[i % subjects.length];
    const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
    const ln = lastNames[Math.floor(Math.random() * lastNames.length)];
    const roll = `MIT${subj.year}${subj.code.slice(0, 2)}${String(i + 1000).padStart(4, '0')}`;
    
    studentsToAdd.push({
      id: uuidv4(),
      roll_number: roll,
      name: `${fn} ${ln}`,
      email: `student${i}@mitadt.edu.in`,
      subject_code: subj.code,
      department: subj.department,
      year: subj.year,
      semester: subj.semester
    });
  }

  await db.Student.bulkCreate(studentsToAdd, { ignoreDuplicates: true });
  console.log(`✅ Added ${studentsToAdd.length} students`);

  console.log('✨ Dummy data seeding complete!');
  process.exit(0);
}

seedDummyData().catch(err => {
  console.error('❌ Failed to seed dummy data:', err);
  process.exit(1);
});
