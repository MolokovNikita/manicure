module.exports = (sequelize, DataTypes) => {
  const DesignLike = sequelize.define('DesignLike', {
    likeId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'like_id',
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
  }, {
    tableName: 'design_likes',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['design_id', 'client_id'],
      },
    ],
  });

  DesignLike.associate = (models) => {
    DesignLike.belongsTo(models.Design, { foreignKey: 'design_id', as: 'design' });
    DesignLike.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
  };

  return DesignLike;
};

