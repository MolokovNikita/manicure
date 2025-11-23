module.exports = (sequelize, DataTypes) => {
  const DesignMaterial = sequelize.define('DesignMaterial', {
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
    materialId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'material_id',
      references: {
        model: 'materials',
        key: 'material_id',
      },
      onDelete: 'CASCADE',
    },
    quantity: {
      type: DataTypes.STRING(50),
    },
    isOptional: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_optional',
    },
  }, {
    tableName: 'design_materials',
    timestamps: false,
    underscored: true,
  });

  return DesignMaterial;
};

