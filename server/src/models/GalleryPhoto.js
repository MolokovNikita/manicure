module.exports = (sequelize, DataTypes) => {
  const GalleryPhoto = sequelize.define('GalleryPhoto', {
    photoId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'photo_id',
    },
    historyId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'history_id',
      references: {
        model: 'manicure_history',
        key: 'history_id',
      },
      onDelete: 'CASCADE',
    },
    photoUrl: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'photo_url',
    },
    description: {
      type: DataTypes.TEXT,
    },
    displayOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'display_order',
    },
    uploadedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'uploaded_at',
    },
  }, {
    tableName: 'gallery_photos',
    timestamps: false,
    underscored: true,
  });

  GalleryPhoto.associate = (models) => {
    GalleryPhoto.belongsTo(models.ManicureHistory, { foreignKey: 'history_id', as: 'history' });
  };

  return GalleryPhoto;
};

