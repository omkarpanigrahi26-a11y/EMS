module.exports = (sequelize, DataTypes) => {
  return sequelize.define('FacultyException', {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    duty_id: {
      type: DataTypes.STRING(36),
      allowNull: false
    },
    faculty_id: {
      type: DataTypes.STRING(36),
      allowNull: false
    },
    exam_id: {
      type: DataTypes.STRING(36),
      allowNull: false
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('Pending', 'Approved', 'Rejected'),
      defaultValue: 'Pending'
    },
    hod_remarks: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    reviewed_by: {
      type: DataTypes.STRING(36),
      allowNull: true
    }
  }, {
    tableName: 'faculty_exceptions'
  });
};
