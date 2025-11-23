module.exports = (sequelize, DataTypes) => {
  const DesignComment = sequelize.define('DesignComment', {
    commentId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'comment_id',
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
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    parentCommentId: {
      type: DataTypes.INTEGER,
      field: 'parent_comment_id',
      references: {
        model: 'design_comments',
        key: 'comment_id',
      },
      onDelete: 'CASCADE',
      allowNull: true,
    },
  }, {
    tableName: 'design_comments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
  });

  DesignComment.associate = (models) => {
    DesignComment.belongsTo(models.Design, { foreignKey: 'design_id', as: 'design' });
    DesignComment.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    DesignComment.belongsTo(models.DesignComment, { foreignKey: 'parent_comment_id', as: 'parent' });
    DesignComment.hasMany(models.DesignComment, { foreignKey: 'parent_comment_id', as: 'replies' });
  };

  return DesignComment;
};

