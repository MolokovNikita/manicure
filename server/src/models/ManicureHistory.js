module.exports = (sequelize, DataTypes) => {
  const ManicureHistory = sequelize.define('ManicureHistory', {
    historyId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'history_id',
    },
    clientId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'client_id',
      references: {
        model: 'clients',
        key: 'client_id',
      },
      onDelete: 'CASCADE',
    },
    designId: {
      type: DataTypes.INTEGER,
      field: 'design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'SET NULL',
    },
    shapeId: {
      type: DataTypes.INTEGER,
      field: 'shape_id',
      references: {
        model: 'nail_shapes',
        key: 'shape_id',
      },
      onDelete: 'SET NULL',
    },
    dateDone: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: 'date_done',
    },
    durationDays: {
      type: DataTypes.INTEGER,
      field: 'duration_days',
    },
    rating: {
      type: DataTypes.INTEGER,
      validate: {
        min: 1,
        max: 5,
      },
    },
    notes: {
      type: DataTypes.TEXT,
    },
    mainPhotoUrl: {
      type: DataTypes.TEXT,
      field: 'main_photo_url',
    },
    wasSuccessful: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'was_successful',
    },
  }, {
    tableName: 'manicure_history',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
  });

  ManicureHistory.associate = (models) => {
    ManicureHistory.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    ManicureHistory.belongsTo(models.Design, { foreignKey: 'design_id', as: 'design' });
    ManicureHistory.belongsTo(models.NailShape, { foreignKey: 'shape_id', as: 'shape' });
    ManicureHistory.belongsToMany(models.Technique, {
      through: models.HistoryTechnique,
      foreignKey: 'history_id',
      otherKey: 'technique_id',
      as: 'techniques',
    });
    ManicureHistory.belongsToMany(models.ManicureColor, {
      through: models.HistoryColor,
      foreignKey: 'history_id',
      otherKey: 'color_id',
      as: 'colors',
    });
    ManicureHistory.hasMany(models.GalleryPhoto, { foreignKey: 'history_id', as: 'galleryPhotos' });
    ManicureHistory.hasMany(models.Comment, { foreignKey: 'history_id', as: 'comments' });
  };

  return ManicureHistory;
};

