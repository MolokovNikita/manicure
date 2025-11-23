module.exports = (sequelize, DataTypes, enums) => {
  const Notification = sequelize.define('Notification', {
    notificationId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'notification_id',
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
    type: {
      type: DataTypes.ENUM(...enums.notificationType),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
    },
    status: {
      type: DataTypes.ENUM(...enums.notificationStatus),
      defaultValue: 'unread',
    },
    relatedDesignId: {
      type: DataTypes.INTEGER,
      field: 'related_design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'SET NULL',
    },
    relatedSubmissionId: {
      type: DataTypes.INTEGER,
      field: 'related_submission_id',
      references: {
        model: 'user_submitted_designs',
        key: 'submission_id',
      },
      onDelete: 'SET NULL',
    },
    actionUrl: {
      type: DataTypes.TEXT,
      field: 'action_url',
    },
    readAt: {
      type: DataTypes.DATE,
      field: 'read_at',
    },
  }, {
    tableName: 'notifications',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
  });

  Notification.associate = (models) => {
    Notification.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    Notification.belongsTo(models.Design, { foreignKey: 'related_design_id', as: 'relatedDesign' });
    Notification.belongsTo(models.UserSubmittedDesign, { foreignKey: 'related_submission_id', as: 'relatedSubmission' });
  };

  return Notification;
};

