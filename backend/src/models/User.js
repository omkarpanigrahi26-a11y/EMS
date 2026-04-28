module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
      validate: { isEmail: true }
    },
    password_hash: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM('admin', 'coordinator', 'faculty', 'hod', 'dean'),
      allowNull: false
    },
    designation: {
      type: DataTypes.ENUM('assistant', 'associate', 'professor'),
      allowNull: true
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    duty_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    // Tracks duties under the standard quota (used for Pass 1 assignments)
    standard_duty_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    // Emergency reserve pool – 4 extra duties per cycle, used in Pass 2 only
    buffer_duties: {
      type: DataTypes.INTEGER,
      defaultValue: 4
    },
    // Credits earned by completing buffer duties, used to reduce standard quota in next cycle
    buffer_credits: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    }
  }, {
    tableName: 'users'
  });

  return User;
};
