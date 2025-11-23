module.exports = (sequelize, DataTypes) => {
  const UserDesignMetadata = sequelize.define('UserDesignMetadata', {
    submissionId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'submission_id',
      references: {
        model: 'user_submitted_designs',
        key: 'submission_id',
      },
      onDelete: 'CASCADE',
    },
    shapeId: {
      type: DataTypes.INTEGER,
      field: 'shape_id',
      references: {
        model: 'nail_shapes',
        key: 'shape_id',
      },
      onDelete: 'SET NULL',
    },
    techniqueIds: {
      type: DataTypes.ARRAY(DataTypes.INTEGER),
      field: 'technique_ids',
    },
    colorIds: {
      type: DataTypes.ARRAY(DataTypes.INTEGER),
      field: 'color_ids',
    },
    tagIds: {
      type: DataTypes.ARRAY(DataTypes.INTEGER),
      field: 'tag_ids',
    },
    materialIds: {
      type: DataTypes.ARRAY(DataTypes.INTEGER),
      field: 'material_ids',
    },
  }, {
    tableName: 'user_design_metadata',
    timestamps: false,
    underscored: true,
  });

  UserDesignMetadata.associate = (models) => {
    UserDesignMetadata.belongsTo(models.UserSubmittedDesign, { foreignKey: 'submission_id', as: 'submission' });
    UserDesignMetadata.belongsTo(models.NailShape, { foreignKey: 'shape_id', as: 'shape' });
  };

  return UserDesignMetadata;
};

