module.exports = (sequelize, DataTypes) => {
  const DesignColor = sequelize.define('DesignColor', {
    designId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'CASCADE',
    },
    colorId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'color_id',
      references: {
        model: 'manicure_colors',
        key: 'color_id',
      },
      onDelete: 'CASCADE',
    },
    isPrimary: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_primary',
    },
    coveragePercentage: {
      type: DataTypes.INTEGER,
      field: 'coverage_percentage',
    },
  }, {
    tableName: 'design_colors',
    timestamps: false,
    underscored: true,
  });

  return DesignColor;
};

