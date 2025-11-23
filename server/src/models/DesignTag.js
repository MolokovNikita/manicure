module.exports = (sequelize, DataTypes) => {
  const DesignTag = sequelize.define('DesignTag', {
    tagId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'tag_id',
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    category: {
      type: DataTypes.STRING(50),
    },
    description: {
      type: DataTypes.TEXT,
    },
    usageCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'usage_count',
    },
  }, {
    tableName: 'design_tags',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
  });

  DesignTag.associate = (models) => {
    DesignTag.belongsToMany(models.Design, {
      through: models.DesignTagsMap,
      foreignKey: 'tag_id',
      otherKey: 'design_id',
      as: 'designs',
    });
  };

  return DesignTag;
};

