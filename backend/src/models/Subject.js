module.exports = (sequelize, DataTypes) => {
  const Subject = sequelize.define('Subject', {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    code: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    year: {
      type: DataTypes.INTEGER,
      validate: { min: 1, max: 4 }
    },
    semester: {
      type: DataTypes.INTEGER,
      validate: { min: 1, max: 8 }
    }
  }, {
    tableName: 'subjects',
    timestamps: false
  });

  return Subject;
};
