module.exports = (sequelize, DataTypes) => {
  const HistoryTechnique = sequelize.define('HistoryTechnique', {
    historyId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'history_id',
      references: {
        model: 'manicure_history',
        key: 'history_id',
      },
      onDelete: 'CASCADE',
    },
    techniqueId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'technique_id',
      references: {
        model: 'techniques',
        key: 'technique_id',
      },
      onDelete: 'CASCADE',
    },
  }, {
    tableName: 'history_techniques',
    timestamps: false,
    underscored: true,
  });

  return HistoryTechnique;
};

