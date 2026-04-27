module.exports = (sequelize, DataTypes) => {
  return sequelize.define('DutyAllocation', {
    id: { type: DataTypes.STRING(36), primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    exam_id: { type: DataTypes.STRING(36), allowNull: false },
    faculty_id: { type: DataTypes.STRING(36), allowNull: false },
    classroom_id: { type: DataTypes.STRING(36) },
    role: { 
      type: DataTypes.ENUM('invigilator', 'chief_invigilator', 'flying_squad'),
      defaultValue: 'invigilator'
    },
    is_manual: { type: DataTypes.BOOLEAN, defaultValue: false },
    status: { 
      type: DataTypes.ENUM('assigned', 'confirmed', 'absent', 'replaced'),
      defaultValue: 'assigned'
    },
    notified_at: { type: DataTypes.DATE, allowNull: true }
  }, { 
    tableName: 'duty_allocations',
    indexes: [{ unique: true, fields: ['exam_id', 'faculty_id'] }]
  });
};
