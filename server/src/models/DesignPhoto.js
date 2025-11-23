module.exports = (sequelize, DataTypes) => {
  const DesignPhoto = sequelize.define('DesignPhoto', {
    photoId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'photo_id',
    },
    designId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'CASCADE',
    },
    photoUrl: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'photo_url',
    },
    displayOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'display_order',
    },
    description: {
      type: DataTypes.TEXT,
    },
    uploadedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'uploaded_at',
    },
  }, {
    tableName: 'design_photos',
    timestamps: false,
    underscored: true,
  });

  DesignPhoto.associate = (models) => {
    DesignPhoto.belongsTo(models.Design, { foreignKey: 'design_id', as: 'design' });
  };

  return DesignPhoto;
};

