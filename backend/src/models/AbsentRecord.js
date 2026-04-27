module.exports = (sequelize, DataTypes) => {
  return sequelize.define('AbsentRecord', {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    exam_id: {
      type: DataTypes.STRING(36),
      allowNull: false
    },
    student_id: {
      type: DataTypes.STRING(36),
      allowNull: false
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    is_valid: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    makeup_exam_id: {
      type: DataTypes.STRING(36),
      allowNull: true    // populated after makeup exam is created
    },
    flagged_by: {
      type: DataTypes.STRING(36),
      allowNull: true
    },
    approval_status: {
      type: DataTypes.ENUM('Pending_Dean_Approval', 'Approved', 'Rejected'),
      defaultValue: 'Pending_Dean_Approval'
    },
    rejection_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'absent_records',
    indexes: [{ unique: true, fields: ['exam_id', 'student_id'] }]
  });
};
