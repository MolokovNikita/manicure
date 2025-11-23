module.exports = (sequelize, DataTypes) => {
  const DesignTagsMap = sequelize.define('DesignTagsMap', {
    designId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'CASCADE',
    },
    tagId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'tag_id',
      references: {
        model: 'design_tags',
        key: 'tag_id',
      },
      onDelete: 'CASCADE',
    },
  }, {
    tableName: 'design_tags_map',
    timestamps: false,
    underscored: true,
  });

  return DesignTagsMap;
};

