module.exports = (sequelize, DataTypes) => {
  return sequelize.define('SystemConfig', {
    key: {
      type: DataTypes.STRING(100),
      primaryKey: true
    },
    value: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    updated_by: {
      type: DataTypes.STRING(36),
      allowNull: true
    }
  }, {
    tableName: 'system_config',
    createdAt: false
  });
};
