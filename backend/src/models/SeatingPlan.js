module.exports = (sequelize, DataTypes) => {
  return sequelize.define('SeatingPlan', {
    id: { type: DataTypes.STRING(36), primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    exam_id: { type: DataTypes.STRING(36), allowNull: false },
    classroom_id: { type: DataTypes.STRING(36), allowNull: false },
    student_id: { type: DataTypes.STRING(36), allowNull: false },
    seat_number: { type: DataTypes.STRING(10) }
  }, { 
    tableName: 'seating_plans',
    updatedAt: false,
    indexes: [{ unique: true, fields: ['exam_id', 'student_id'] }]
  });
};
