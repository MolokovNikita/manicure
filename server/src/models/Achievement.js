module.exports = (sequelize, DataTypes) => {
  const Achievement = sequelize.define('Achievement', {
    achievementId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'achievement_id',
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
    },
    iconUrl: {
      type: DataTypes.TEXT,
      field: 'icon_url',
    },
    criteriaType: {
      type: DataTypes.STRING(50),
      field: 'criteria_type',
    },
    criteriaValue: {
      type: DataTypes.INTEGER,
      field: 'criteria_value',
    },
    points: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    rarity: {
      type: DataTypes.STRING(20),
      defaultValue: 'common',
    },
  }, {
    tableName: 'achievements',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
  });

  Achievement.associate = (models) => {
    Achievement.belongsToMany(models.Client, {
      through: 'client_achievements',
      foreignKey: 'achievement_id',
      otherKey: 'client_id',
      as: 'clients',
    });
  };

  return Achievement;
};

