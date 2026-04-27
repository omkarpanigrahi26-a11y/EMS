module.exports = (sequelize, DataTypes) => {
  const SystemLog = sequelize.define('SystemLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.STRING(36),
      allowNull: true,
      comment: 'ID of the user (admin/coordinator) who performed the action'
    },
    action: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: 'e.g., CREATE_USER, REVOKE_ACCESS, EXAM_OVERRIDE'
    },
    targetId: {
      type: DataTypes.STRING(36),
      allowNull: true,
      comment: 'ID of the affected entity (user, exam, etc.)'
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional metadata regarding the action'
    }
  }, {
    tableName: 'system_logs',
    timestamps: true,
    updatedAt: false // We only need createdAt (timestamp of action)
  });

  return SystemLog;
};
