/**
 * HOD/Dean Dashboard Test Seeder
 * ==============================
 * This script adds specific dummy data for testing the HOD module,
 * including an HOD user, pending exams, and oversight exceptions.
 */

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../models');

async function seedHOD() {
  console.log('\n🌱 Adding HOD/Dean Test Data...\n');

  try {
    const passwordHash = await bcrypt.hash('password123', 10);

    // 1. HOD & Dean Users
    const roles = ['hod', 'dean'];
    for (const role of roles) {
      await db.User.upsert({
        id: uuidv4(),
        name: `Dr. ${role.toUpperCase()} User`,
        email: `${role}@mitadt.edu.in`,
        password_hash: passwordHash,
        role: role,
        department: 'Information Technology',
        is_active: true
      });
    }
    console.log('✅ HOD & Dean users created (hod@mitadt.edu.in / password123)');

    // 2. Mock Exams for Approval
    const itSubject = await db.Subject.findOne({ where: { department: 'Information Technology' } });
    if (itSubject) {
      const pendingExams = [
        {
          id: uuidv4(),
          subject_id: itSubject.id,
          date: '2026-05-10',
          start_time: '10:00:00',
          end_time: '13:00:00',
          department: 'Information Technology',
          year: 3,
          semester: 6,
          student_count: 45,
          status: 'scheduled',
          approval_status: 'Pending'
        },
        {
          id: uuidv4(),
          subject_id: itSubject.id,
          date: '2026-05-12',
          start_time: '14:00:00',
          end_time: '17:00:00',
          department: 'Information Technology',
          year: 3,
          semester: 6,
          student_count: 52,
          status: 'scheduled',
          approval_status: 'Needs Revision',
          exam_notes: 'Please check faculty availability'
        }
      ];

      for (const ex of pendingExams) {
        const [examRecord] = await db.Exam.upsert(ex);
        
        // Add draft allocations
        const facultyGroup = await db.User.findAll({ where: { role: 'faculty' }, limit: 2 });
        for (const f of facultyGroup) {
          await db.DutyAllocation.create({
            id: uuidv4(),
            exam_id: ex.id,
            faculty_id: f.id,
            role: 'invigilator',
            status: 'assigned'
          });
        }
      }
      console.log('✅ 2 Draft Exams with allocations created for review.');
    }

    // 3. Mock Exceptions for Oversight
    const firstStudent = await db.Student.findOne();
    const firstExam = await db.Exam.findOne({ where: { status: 'completed' } });
    
    if (firstStudent && firstExam) {
      await db.AbsentRecord.upsert({
        id: uuidv4(),
        exam_id: firstExam.id,
        student_id: firstStudent.id,
        reason: 'Medical Emergency - Documented',
        is_valid: true
      });
      console.log('✅ Dummy Exception (Absent Record) created for oversight.');
    }

    console.log('\n🚀 HOD Seeding Complete! Enjoy testing.\n');
  } catch (err) {
    console.error('❌ HOD Seed failed:', err);
  } finally {
    await db.sequelize.close();
  }
}

seedHOD();
