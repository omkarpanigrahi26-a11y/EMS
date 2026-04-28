module.exports = (sequelize, DataTypes) => {
  const Student = sequelize.define('Student', {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    roll_number: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: true,
      validate: { isEmail: true }
    },
    subject_code: {
      type: DataTypes.STRING(20),
      allowNull: true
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
    },
    // Position in the uploaded CSV — students are seated in this strict order
    csv_sequence: {
      type: DataTypes.INTEGER,
      allowNull: true
    }
  }, {
    tableName: 'students',
    timestamps: false
  });

  return Student;
};
