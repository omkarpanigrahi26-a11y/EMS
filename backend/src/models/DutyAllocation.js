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
    // New: distinguishes the allocation type in the multi-pass engine
    role_type: {
      type: DataTypes.ENUM('Primary Invigilator', 'Reliever'),
      defaultValue: 'Primary Invigilator'
    },
    // Tracks if this slot was filled via the emergency buffer pool (Pass 2)
    is_buffer_assignment: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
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
