const { Sequelize } = require('sequelize');
const sequelize = require('../config/db');

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

// ── Import Models ──────────────────────────────────────────────
db.User           = require('./User')(sequelize, Sequelize);
db.Subject        = require('./Subject')(sequelize, Sequelize);
db.Student        = require('./Student')(sequelize, Sequelize);
db.Exam           = require('./Exam')(sequelize, Sequelize);
db.Classroom      = require('./Classroom')(sequelize, Sequelize);
db.DutyAllocation = require('./DutyAllocation')(sequelize, Sequelize);
db.Preference     = require('./Preference')(sequelize, Sequelize);
db.SeatingPlan    = require('./SeatingPlan')(sequelize, Sequelize);
db.ActivityLog    = require('./ActivityLog')(sequelize, Sequelize);
// New models
db.SystemConfig   = require('./SystemConfig')(sequelize, Sequelize);
db.MakeupExam     = require('./MakeupExam')(sequelize, Sequelize);
db.AbsentRecord   = require('./AbsentRecord')(sequelize, Sequelize);
db.SystemLog      = require('./SystemLog')(sequelize, Sequelize);
db.FacultyException = require('./FacultyException')(sequelize, Sequelize);

// ── Associations ───────────────────────────────────────────────

// Exam ↔ Subject
db.Exam.belongsTo(db.Subject, { foreignKey: 'subject_id', as: 'subject' });
db.Subject.hasMany(db.Exam, { foreignKey: 'subject_id' });

// Exam self-reference (makeup)
db.Exam.belongsTo(db.Exam, { foreignKey: 'parent_exam_id', as: 'parentExam' });
db.Exam.hasMany(db.Exam, { foreignKey: 'parent_exam_id', as: 'makeupExams' });

// Student ↔ Subject
db.Student.belongsTo(db.Subject, { foreignKey: 'subject_code', targetKey: 'code', as: 'subject', constraints: false });
db.Subject.hasMany(db.Student, { foreignKey: 'subject_code', sourceKey: 'code', constraints: false });

// Exam ↔ User (creator)
db.Exam.belongsTo(db.User, { foreignKey: 'created_by', as: 'creator' });

// DutyAllocation
db.DutyAllocation.belongsTo(db.Exam,      { foreignKey: 'exam_id',      as: 'exam' });
db.DutyAllocation.belongsTo(db.User,      { foreignKey: 'faculty_id',   as: 'faculty' });
db.DutyAllocation.belongsTo(db.Classroom, { foreignKey: 'classroom_id', as: 'classroom' });
db.Exam.hasMany(db.DutyAllocation, { foreignKey: 'exam_id', as: 'allocations' });
db.User.hasMany(db.DutyAllocation, { foreignKey: 'faculty_id', as: 'duties' });

// Preferences
db.Preference.belongsTo(db.User, { foreignKey: 'faculty_id', as: 'faculty' });
db.Preference.belongsTo(db.Exam, { foreignKey: 'exam_id',    as: 'exam' });
db.Exam.hasMany(db.Preference,   { foreignKey: 'exam_id',    as: 'preferences' });
db.User.hasMany(db.Preference,   { foreignKey: 'faculty_id', as: 'preferences' });

// SeatingPlan
db.SeatingPlan.belongsTo(db.Exam,      { foreignKey: 'exam_id',      as: 'exam' });
db.SeatingPlan.belongsTo(db.Classroom, { foreignKey: 'classroom_id', as: 'classroom' });
db.SeatingPlan.belongsTo(db.Student,   { foreignKey: 'student_id',   as: 'student' });
db.Exam.hasMany(db.SeatingPlan,        { foreignKey: 'exam_id',      as: 'seating' });

// MakeupExam
db.MakeupExam.belongsTo(db.Exam, { foreignKey: 'original_exam_id', as: 'originalExam' });
db.MakeupExam.belongsTo(db.Exam, { foreignKey: 'new_exam_id',      as: 'newExam' });

// AbsentRecord
db.AbsentRecord.belongsTo(db.Exam,       { foreignKey: 'exam_id',       as: 'exam' });
db.AbsentRecord.belongsTo(db.Student,    { foreignKey: 'student_id',    as: 'student' });
db.AbsentRecord.belongsTo(db.MakeupExam, { foreignKey: 'makeup_exam_id',as: 'makeupExam' });
db.Exam.hasMany(db.AbsentRecord,         { foreignKey: 'exam_id',       as: 'absentRecords' });
db.Student.hasMany(db.AbsentRecord,      { foreignKey: 'student_id',    as: 'absences' });

// FacultyException
db.FacultyException.belongsTo(db.User,           { foreignKey: 'faculty_id', as: 'faculty' });
db.FacultyException.belongsTo(db.DutyAllocation, { foreignKey: 'duty_id',    as: 'duty' });
db.FacultyException.belongsTo(db.Exam,           { foreignKey: 'exam_id',    as: 'exam' });
db.User.hasMany(db.FacultyException,             { foreignKey: 'faculty_id', as: 'exceptions' });
db.DutyAllocation.hasOne(db.FacultyException,    { foreignKey: 'duty_id',    as: 'exception' });

// Faculty ↔ Subject (Many-to-Many)
db.User.belongsToMany(db.Subject, { through: 'faculty_subjects', foreignKey: 'faculty_id', otherKey: 'subject_id' });
db.Subject.belongsToMany(db.User, { through: 'faculty_subjects', foreignKey: 'subject_id', otherKey: 'faculty_id' });

// SystemLog ↔ User
db.SystemLog.belongsTo(db.User, { foreignKey: 'userId', as: 'user' });
db.User.hasMany(db.SystemLog, { foreignKey: 'userId', as: 'systemLogs' });

module.exports = db;
