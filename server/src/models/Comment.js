module.exports = (sequelize, DataTypes) => {
  const Comment = sequelize.define('Comment', {
    commentId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'comment_id',
    },
    historyId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'history_id',
      references: {
        model: 'manicure_history',
        key: 'history_id',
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
  }, {
    tableName: 'comments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
  });

  Comment.associate = (models) => {
    Comment.belongsTo(models.ManicureHistory, { foreignKey: 'history_id', as: 'history' });
    Comment.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
  };

  return Comment;
};

