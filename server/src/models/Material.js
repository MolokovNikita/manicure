module.exports = (sequelize, DataTypes) => {
  const Material = sequelize.define('Material', {
    materialId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'material_id',
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    brand: {
      type: DataTypes.STRING(100),
    },
    type: {
      type: DataTypes.STRING(50),
    },
    description: {
      type: DataTypes.TEXT,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
    },
    whereToBuy: {
      type: DataTypes.TEXT,
      field: 'where_to_buy',
    },
    photoUrl: {
      type: DataTypes.TEXT,
      field: 'photo_url',
    },
  }, {
    tableName: 'materials',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
  });

  Material.associate = (models) => {
    Material.belongsToMany(models.Design, {
      through: models.DesignMaterial,
      foreignKey: 'material_id',
      otherKey: 'design_id',
      as: 'designs',
    });
  };

  return Material;
};

