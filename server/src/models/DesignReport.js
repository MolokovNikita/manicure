module.exports = (sequelize, DataTypes) => {
  const DesignReport = sequelize.define('DesignReport', {
    reportId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'report_id',
    },
    designId: {
      type: DataTypes.INTEGER,
      field: 'design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'CASCADE',
    },
    submissionId: {
      type: DataTypes.INTEGER,
      field: 'submission_id',
      references: {
        model: 'user_submitted_designs',
        key: 'submission_id',
      },
      onDelete: 'CASCADE',
    },
    reportedBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'reported_by',
      references: {
        model: 'clients',
        key: 'client_id',
      },
      onDelete: 'CASCADE',
    },
    reason: {
      type: DataTypes.STRING(100),
    },
    description: {
      type: DataTypes.TEXT,
    },
    status: {
      type: DataTypes.STRING(20),
      defaultValue: 'pending',
    },
    resolvedAt: {
      type: DataTypes.DATE,
      field: 'resolved_at',
    },
  }, {
    tableName: 'design_reports',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
  });

  DesignReport.associate = (models) => {
    DesignReport.belongsTo(models.Design, { foreignKey: 'design_id', as: 'design' });
    DesignReport.belongsTo(models.UserSubmittedDesign, { foreignKey: 'submission_id', as: 'submission' });
    DesignReport.belongsTo(models.Client, { foreignKey: 'reported_by', as: 'reporter' });
  };

  return DesignReport;
};

