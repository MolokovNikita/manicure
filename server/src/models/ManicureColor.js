module.exports = (sequelize, DataTypes, enums) => {
  const ManicureColor = sequelize.define('ManicureColor', {
    colorId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'color_id',
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    hexCode: {
      type: DataTypes.STRING(7),
      allowNull: false,
      field: 'hex_code',
      validate: {
        is: /^#[0-9A-F]{6}$/i,
      },
    },
    colorTemperature: {
      type: DataTypes.ENUM(...enums.colorTemperature),
      defaultValue: 'neutral',
      field: 'color_temperature',
    },
    brand: {
      type: DataTypes.STRING(100),
    },
    collection: {
      type: DataTypes.STRING(100),
    },
    isPopular: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_popular',
    },
  }, {
    tableName: 'manicure_colors',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
  });

  ManicureColor.associate = (models) => {
    ManicureColor.belongsToMany(models.Design, {
      through: models.DesignColor,
      foreignKey: 'color_id',
      otherKey: 'design_id',
      as: 'designs',
    });
    ManicureColor.belongsToMany(models.ManicureHistory, {
      through: models.HistoryColor,
      foreignKey: 'color_id',
      otherKey: 'history_id',
      as: 'manicureHistory',
    });
  };

  return ManicureColor;
};

