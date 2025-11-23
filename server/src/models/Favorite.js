module.exports = (sequelize, DataTypes, enums) => {
  const Favorite = sequelize.define('Favorite', {
    favoriteId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'favorite_id',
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
      allowNull: false,
      field: 'design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'CASCADE',
    },
    category: {
      type: DataTypes.ENUM(...enums.favoriteCategory),
      defaultValue: 'liked',
    },
    notes: {
      type: DataTypes.TEXT,
    },
    addedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'added_at',
    },
  }, {
    tableName: 'favorites',
    timestamps: false,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['client_id', 'design_id'],
      },
    ],
  });

  Favorite.associate = (models) => {
    Favorite.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    Favorite.belongsTo(models.Design, { foreignKey: 'design_id', as: 'design' });
  };

  return Favorite;
};

