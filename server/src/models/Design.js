module.exports = (sequelize, DataTypes, enums) => {
  const Design = sequelize.define('Design', {
    designId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'design_id',
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    difficulty: {
      type: DataTypes.ENUM(...enums.difficultyLevel),
      defaultValue: 'medium',
    },
    popularityScore: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'popularity_score',
    },
    previewPhotoUrl: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'preview_photo_url',
    },
    source: {
      type: DataTypes.ENUM(...enums.contentSource),
      defaultValue: 'admin',
    },
    originalAuthorId: {
      type: DataTypes.INTEGER,
      field: 'original_author_id',
      references: {
        model: 'clients',
        key: 'client_id',
      },
      onDelete: 'SET NULL',
    },
    isFeatured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_featured',
    },
    viewCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'view_count',
    },
    likeCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'like_count',
    },
  }, {
    tableName: 'designs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
  });

  Design.associate = (models) => {
    Design.belongsTo(models.Client, { foreignKey: 'original_author_id', as: 'author' });
    Design.hasMany(models.DesignPhoto, { foreignKey: 'design_id', as: 'photos' });
    Design.hasOne(models.DesignMLMetadata, { foreignKey: 'design_id', as: 'mlMetadata' });
    Design.belongsToMany(models.Technique, {
      through: models.DesignTechniquesMap,
      foreignKey: 'design_id',
      otherKey: 'technique_id',
      as: 'techniques',
    });
    Design.belongsToMany(models.ManicureColor, {
      through: models.DesignColor,
      foreignKey: 'design_id',
      otherKey: 'color_id',
      as: 'colors',
    });
    Design.belongsToMany(models.Material, {
      through: models.DesignMaterial,
      foreignKey: 'design_id',
      otherKey: 'material_id',
      as: 'materials',
    });
    Design.belongsToMany(models.DesignTag, {
      through: models.DesignTagsMap,
      foreignKey: 'design_id',
      otherKey: 'tag_id',
      as: 'tags',
    });
    Design.hasMany(models.Favorite, { foreignKey: 'design_id', as: 'favorites' });
    Design.hasMany(models.DesignView, { foreignKey: 'design_id', as: 'views' });
    Design.hasMany(models.DesignLike, { foreignKey: 'design_id', as: 'likes' });
    Design.hasMany(models.DesignComment, { foreignKey: 'design_id', as: 'comments' });
    Design.hasMany(models.ManicureHistory, { foreignKey: 'design_id', as: 'manicureHistory' });
    Design.hasMany(models.DesignReport, { foreignKey: 'design_id', as: 'reports' });
    Design.hasMany(models.Notification, { foreignKey: 'related_design_id', as: 'notifications' });
  };

  return Design;
};

