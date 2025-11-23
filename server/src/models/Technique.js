module.exports = (sequelize, DataTypes, enums) => {
  const Technique = sequelize.define('Technique', {
    techniqueId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'technique_id',
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
    },
    difficulty: {
      type: DataTypes.ENUM(...enums.difficultyLevel),
      defaultValue: 'medium',
    },
    averageTimeMinutes: {
      type: DataTypes.INTEGER,
      field: 'average_time_minutes',
    },
    previewPhotoUrl: {
      type: DataTypes.TEXT,
      field: 'preview_photo_url',
    },
    videoTutorialUrl: {
      type: DataTypes.TEXT,
      field: 'video_tutorial_url',
    },
    popularityScore: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'popularity_score',
    },
  }, {
    tableName: 'techniques',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
  });

  Technique.associate = (models) => {
    Technique.belongsToMany(models.Design, {
      through: models.DesignTechniquesMap,
      foreignKey: 'technique_id',
      otherKey: 'design_id',
      as: 'designs',
    });
    Technique.belongsToMany(models.ManicureHistory, {
      through: models.HistoryTechnique,
      foreignKey: 'technique_id',
      otherKey: 'history_id',
      as: 'manicureHistory',
    });
  };

  return Technique;
};

