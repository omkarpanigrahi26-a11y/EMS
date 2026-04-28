module.exports = (sequelize, DataTypes) => {
  return sequelize.define('Classroom', {
    id: { 
      type: DataTypes.STRING(36), 
      primaryKey: true, 
      defaultValue: DataTypes.UUIDV4 
    },
    raw_code: { 
      type: DataTypes.STRING(20), 
      allowNull: false, 
      unique: true 
    },
    block: { 
      type: DataTypes.STRING(5),
      allowNull: false 
    },
    block_name: { 
      type: DataTypes.STRING(50) 
    },
    floor: { 
      type: DataTypes.INTEGER, 
      allowNull: false 
    },
    room_number: { 
      type: DataTypes.INTEGER, 
      allowNull: false 
    },
    capacity: { 
      type: DataTypes.INTEGER, 
      allowNull: false, 
      validate: { min: 1 } 
    },
    has_projector: { 
      type: DataTypes.BOOLEAN, 
      defaultValue: false 
    },
    is_available: { 
      type: DataTypes.BOOLEAN, 
      defaultValue: true 
    },
    // Sequence number from CSV upload — allocation happens in this strict order
    csv_sequence: {
      type: DataTypes.INTEGER,
      allowNull: true
    }
  }, { 
    tableName: 'classrooms', 
    timestamps: false 
  });
};
