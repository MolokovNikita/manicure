module.exports = (sequelize, DataTypes) => {
  const DesignTechniquesMap = sequelize.define('DesignTechniquesMap', {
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
    techniqueId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'technique_id',
      references: {
        model: 'techniques',
        key: 'technique_id',
      },
      onDelete: 'CASCADE',
    },
    isPrimary: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_primary',
    },
  }, {
    tableName: 'design_techniques_map',
    timestamps: false,
    underscored: true,
  });

  return DesignTechniquesMap;
};

