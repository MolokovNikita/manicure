module.exports = (sequelize, DataTypes) => {
  const NailShape = sequelize.define('NailShape', {
    shapeId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'shape_id',
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
    },
    previewPhotoUrl: {
      type: DataTypes.TEXT,
      field: 'preview_photo_url',
    },
    popularityScore: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'popularity_score',
    },
  }, {
    tableName: 'nail_shapes',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
  });

  NailShape.associate = (models) => {
    NailShape.hasMany(models.ManicureHistory, { foreignKey: 'shape_id', as: 'manicureHistory' });
    NailShape.hasMany(models.UserDesignMetadata, { foreignKey: 'shape_id', as: 'userDesignMetadata' });
  };

  return NailShape;
};

