const db = require('./src/models');
const { v4: uuidv4 } = require('uuid');

async function seedPreferences() {
  try {
    // 1. Sync models if needed
    await db.sequelize.sync();

    // 2. Get some faculty
    const facultyList = await db.User.findAll({
      where: { role: 'faculty', is_active: true },
      limit: 5
    });

    if (facultyList.length === 0) {
      console.log('No active faculty found. Creating dummy faculty...');
      // Create a dummy faculty if none exist
      const dummyFaculty = await db.User.create({
        id: uuidv4(),
        name: 'Demo Faculty',
        email: 'demofaculty@college.edu',
        password_hash: 'dummyhash',
        role: 'faculty',
        department: 'Computer Science',
        is_active: true
      });
      facultyList.push(dummyFaculty);
    }

    // 3. Get some exams
    let examsList = await db.Exam.findAll({
      limit: 5
    });

    if (examsList.length === 0) {
      console.log('No exams found. Creating dummy exam...');
      // Create a dummy subject and exam if none exist
      const [subject] = await db.Subject.findOrCreate({
        where: { code: 'DEMO101' },
        defaults: {
          code: 'DEMO101',
          name: 'Demo Subject',
          department: 'Computer Science',
          semester: 1
        }
      });
      
      const dummyExam = await db.Exam.create({
        id: uuidv4(),
        subject_id: subject.id,
        date: new Date(Date.now() + 86400000 * 5), // 5 days from now
        start_time: '10:00:00',
        end_time: '13:00:00',
        exam_type: 'midterm',
        status: 'draft',
        required_invigilators: 2
      });
      examsList.push(dummyExam);
    }

    console.log(`Found ${facultyList.length} faculty and ${examsList.length} exams.`);

    // 4. Create preferences
    const preferencesData = [];
    
    for (let i = 0; i < facultyList.length; i++) {
      for (let j = 0; j < Math.min(2, examsList.length); j++) {
        // Faculty i prefers Exam j with priority j+1
        const faculty = facultyList[i];
        const exam = examsList[j];
        
        // Check if exists
        const exists = await db.Preference.findOne({
          where: { faculty_id: faculty.id, exam_id: exam.id }
        });
        
        if (!exists) {
          preferencesData.push({
            id: uuidv4(),
            faculty_id: faculty.id,
            exam_id: exam.id,
            priority: (j % 3) + 1,
            note: `Demo preference generated for testing`
          });
        }
      }
    }

    if (preferencesData.length > 0) {
      await db.Preference.bulkCreate(preferencesData);
      console.log(`Successfully seeded ${preferencesData.length} dummy preferences.`);
    } else {
      console.log('Preferences already exist for these faculty/exams. No new data added.');
    }

  } catch (error) {
    console.error('Error seeding preferences:', error);
  } finally {
    process.exit(0);
  }
}

seedPreferences();
