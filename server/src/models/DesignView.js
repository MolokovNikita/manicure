module.exports = (sequelize, DataTypes) => {
  const DesignView = sequelize.define('DesignView', {
    viewId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'view_id',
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
      field: 'client_id',
      references: {
        model: 'clients',
        key: 'client_id',
      },
      onDelete: 'SET NULL',
    },
    sessionId: {
      type: DataTypes.STRING(100),
      field: 'session_id',
    },
    ipAddress: {
      type: DataTypes.INET,
      field: 'ip_address',
    },
    viewedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'viewed_at',
    },
  }, {
    tableName: 'design_views',
    timestamps: false,
    underscored: true,
  });

  DesignView.associate = (models) => {
    DesignView.belongsTo(models.Design, { foreignKey: 'design_id', as: 'design' });
    DesignView.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
  };

  return DesignView;
};

