module.exports = (sequelize, DataTypes) => {
  const ProfileSetting = sequelize.define('ProfileSetting', {
    settingId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'setting_id',
    },
    clientId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      field: 'client_id',
      references: {
        model: 'clients',
        key: 'client_id',
      },
      onDelete: 'CASCADE',
    },
    notificationsEnabled: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'notifications_enabled',
    },
    reminderFrequencyDays: {
      type: DataTypes.INTEGER,
      defaultValue: 21,
      field: 'reminder_frequency_days',
    },
    galleryIsPublic: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'gallery_is_public',
    },
    preferredNailLength: {
      type: DataTypes.STRING(20),
      field: 'preferred_nail_length',
    },
    allowDesignSuggestions: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'allow_design_suggestions',
    },
    autoTagUploads: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'auto_tag_uploads',
    },
  }, {
    tableName: 'profile_settings',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
  });

  ProfileSetting.associate = (models) => {
    ProfileSetting.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
  };

  return ProfileSetting;
};

