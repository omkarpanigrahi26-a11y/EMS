module.exports = (sequelize, DataTypes) => {
  return sequelize.define('Exam', {
    id: { type: DataTypes.STRING(36), primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    subject_id: { type: DataTypes.STRING(36), allowNull: false },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    start_time: { type: DataTypes.TIME, allowNull: false },
    end_time: { type: DataTypes.TIME, allowNull: false },
    department: { type: DataTypes.STRING(100) },
    year: { type: DataTypes.INTEGER },
    semester: { type: DataTypes.INTEGER },
    student_count: { type: DataTypes.INTEGER, defaultValue: 0 },
    status: { 
      type: DataTypes.ENUM('scheduled', 'ongoing', 'completed', 'cancelled'),
      defaultValue: 'scheduled'
    },
    created_by: { type: DataTypes.STRING(36) },
    // Allocation lifecycle
    allocation_published: { type: DataTypes.BOOLEAN, defaultValue: false },
    approval_status: {
      type: DataTypes.ENUM('Pending', 'Approved', 'Needs Revision'),
      defaultValue: 'Pending'
    },
    exam_notes: { type: DataTypes.TEXT, allowNull: true }
  }, { tableName: 'exams' });
};
