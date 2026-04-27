module.exports = (sequelize, DataTypes) => {
  return sequelize.define('ActivityLog', {
    id: { type: DataTypes.STRING(36), primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    user_id: { type: DataTypes.STRING(36) },
    action: { type: DataTypes.STRING(100), allowNull: false },
    entity: { type: DataTypes.STRING(50) },
    entity_id: { type: DataTypes.STRING(36) },
    metadata: { type: DataTypes.JSON },
    ip_address: { type: DataTypes.STRING(45) }
  }, { tableName: 'activity_logs', updatedAt: false });
};
