module.exports = (sequelize, DataTypes, enums) => {
  const UserSubmittedDesign = sequelize.define('UserSubmittedDesign', {
    submissionId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'submission_id',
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
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    difficulty: {
      type: DataTypes.ENUM(...enums.difficultyLevel),
      defaultValue: 'medium',
    },
    status: {
      type: DataTypes.ENUM(...enums.moderationStatus),
      defaultValue: 'pending',
    },
    moderationNotes: {
      type: DataTypes.TEXT,
      field: 'moderation_notes',
    },
    autoFlags: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      field: 'auto_flags',
    },
    confidenceScore: {
      type: DataTypes.DECIMAL(3, 2),
      field: 'confidence_score',
    },
    approvedDesignId: {
      type: DataTypes.INTEGER,
      field: 'approved_design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'SET NULL',
    },
    submittedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'submitted_at',
    },
    reviewedAt: {
      type: DataTypes.DATE,
      field: 'reviewed_at',
    },
    reviewedBy: {
      type: DataTypes.INTEGER,
      field: 'reviewed_by',
      references: {
        model: 'clients',
        key: 'client_id',
      },
      onDelete: 'SET NULL',
    },
  }, {
    tableName: 'user_submitted_designs',
    timestamps: false,
    underscored: true,
  });

  UserSubmittedDesign.associate = (models) => {
    UserSubmittedDesign.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    UserSubmittedDesign.belongsTo(models.Design, { foreignKey: 'approved_design_id', as: 'approvedDesign' });
    UserSubmittedDesign.belongsTo(models.Client, { foreignKey: 'reviewed_by', as: 'reviewer' });
    UserSubmittedDesign.hasOne(models.UserDesignMetadata, { foreignKey: 'submission_id', as: 'metadata' });
    UserSubmittedDesign.hasMany(models.UserDesignPhoto, { foreignKey: 'submission_id', as: 'photos' });
    UserSubmittedDesign.hasMany(models.DesignReport, { foreignKey: 'submission_id', as: 'reports' });
    UserSubmittedDesign.hasMany(models.Notification, { foreignKey: 'related_submission_id', as: 'notifications' });
  };

  return UserSubmittedDesign;
};

