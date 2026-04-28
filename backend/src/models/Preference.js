module.exports = (sequelize, DataTypes) => {
  return sequelize.define('Preference', {
    id:         { type: DataTypes.STRING(36), primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    faculty_id: { type: DataTypes.STRING(36), allowNull: false },
    exam_id:    { type: DataTypes.STRING(36), allowNull: false },
    priority:   { type: DataTypes.INTEGER, defaultValue: 1, validate: { min: 1, max: 3 } },
    note:       { type: DataTypes.STRING(255), allowNull: true },

    // --- NEW fields for the Approval Loop ---
    // Faculty must give a reason why they want this exam
    reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    // Coordinator reviews and approves/rejects
    status: {
      type: DataTypes.ENUM('Pending', 'Approved', 'Rejected'),
      defaultValue: 'Pending'
    },
    reviewed_by: {
      type: DataTypes.STRING(36),
      allowNull: true
    }
  }, {
    tableName:  'preferences',
    updatedAt:  false,
    indexes: [{ unique: true, fields: ['faculty_id', 'exam_id'] }]
  });
};
