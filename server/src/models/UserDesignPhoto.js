module.exports = (sequelize, DataTypes) => {
  const UserDesignPhoto = sequelize.define('UserDesignPhoto', {
    photoId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'photo_id',
    },
    submissionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'submission_id',
      references: {
        model: 'user_submitted_designs',
        key: 'submission_id',
      },
      onDelete: 'CASCADE',
    },
    photoUrl: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'photo_url',
    },
    isPrimary: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_primary',
    },
    fileSizeKb: {
      type: DataTypes.INTEGER,
      field: 'file_size_kb',
    },
    width: {
      type: DataTypes.INTEGER,
    },
    height: {
      type: DataTypes.INTEGER,
    },
    uploadedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'uploaded_at',
    },
  }, {
    tableName: 'user_design_photos',
    timestamps: false,
    underscored: true,
  });

  UserDesignPhoto.associate = (models) => {
    UserDesignPhoto.belongsTo(models.UserSubmittedDesign, { foreignKey: 'submission_id', as: 'submission' });
  };

  return UserDesignPhoto;
};

