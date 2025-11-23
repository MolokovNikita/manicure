module.exports = (sequelize, DataTypes, enums) => {
  const Client = sequelize.define('Client', {
    clientId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'client_id',
    },
    firstName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'first_name',
    },
    lastName: {
      type: DataTypes.STRING(100),
      field: 'last_name',
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    phone: {
      type: DataTypes.STRING(20),
    },
    dateOfBirth: {
      type: DataTypes.DATEONLY,
      field: 'date_of_birth',
    },
    registrationDate: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'registration_date',
    },
    avatarUrl: {
      type: DataTypes.TEXT,
      field: 'avatar_url',
    },
    preferredColorTemperature: {
      type: DataTypes.ENUM(...enums.colorTemperature),
      field: 'preferred_color_temperature',
    },
    bio: {
      type: DataTypes.TEXT,
    },
    totalDesignsAdded: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'total_designs_added',
    },
    reputationScore: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'reputation_score',
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_verified',
    },
    role: {
      type: DataTypes.ENUM(...enums.userRole),
      defaultValue: 'user',
      field: 'role',
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      field: 'password_hash',
    },
  }, {
    tableName: 'clients',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
  });

  Client.associate = (models) => {
    Client.hasOne(models.ProfileSetting, { foreignKey: 'client_id', as: 'profileSettings' });
    Client.hasMany(models.ManicureHistory, { foreignKey: 'client_id', as: 'manicureHistory' });
    Client.hasMany(models.Favorite, { foreignKey: 'client_id', as: 'favorites' });
    Client.hasMany(models.UserSubmittedDesign, { foreignKey: 'client_id', as: 'submittedDesigns' });
    Client.hasMany(models.Notification, { foreignKey: 'client_id', as: 'notifications' });
    Client.hasMany(models.Design, { foreignKey: 'original_author_id', as: 'authoredDesigns' });
    Client.belongsToMany(models.Achievement, {
      through: models.ClientAchievement,
      foreignKey: 'client_id',
      otherKey: 'achievement_id',
      as: 'achievements',
    });
  };

  return Client;
};

