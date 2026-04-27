module.exports = (sequelize, DataTypes) => {
  return sequelize.define('Preference', {
    id: { type: DataTypes.STRING(36), primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    faculty_id: { type: DataTypes.STRING(36), allowNull: false },
    exam_id: { type: DataTypes.STRING(36), allowNull: false },
    priority: { type: DataTypes.INTEGER, defaultValue: 1, validate: { min: 1, max: 3 } },
    note: { type: DataTypes.STRING(255), allowNull: true }
  }, { 
    tableName: 'preferences',
    updatedAt: false,
    indexes: [{ unique: true, fields: ['faculty_id', 'exam_id'] }]
  });
};

