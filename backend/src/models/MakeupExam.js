module.exports = (sequelize, DataTypes) => {
  return sequelize.define('MakeupExam', {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    original_exam_id: {
      type: DataTypes.STRING(36),
      allowNull: false
    },
    new_exam_id: {
      type: DataTypes.STRING(36),
      allowNull: true   // set after clone
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('pending', 'scheduled', 'completed'),
      defaultValue: 'pending'
    },
    created_by: {
      type: DataTypes.STRING(36),
      allowNull: true
    }
  }, {
    tableName: 'makeup_exams'
  });
};
