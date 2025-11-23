module.exports = (sequelize, DataTypes) => {
  const ClientAchievement = sequelize.define('ClientAchievement', {
    clientId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'client_id',
      references: {
        model: 'clients',
        key: 'client_id',
      },
      onDelete: 'CASCADE',
    },
    achievementId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'achievement_id',
      references: {
        model: 'achievements',
        key: 'achievement_id',
      },
      onDelete: 'CASCADE',
    },
    earnedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'earned_at',
    },
    progressValue: {
      type: DataTypes.INTEGER,
      field: 'progress_value',
    },
    isDisplayed: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'is_displayed',
    },
  }, {
    tableName: 'client_achievements',
    timestamps: false,
    underscored: true,
  });

  ClientAchievement.associate = (models) => {
    ClientAchievement.belongsTo(models.Achievement, {
      foreignKey: 'achievement_id',
      as: 'achievement',
    });
    ClientAchievement.belongsTo(models.Client, {
      foreignKey: 'client_id',
      as: 'client',
    });
  };

  return ClientAchievement;
};

