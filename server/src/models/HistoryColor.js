module.exports = (sequelize, DataTypes) => {
  const HistoryColor = sequelize.define('HistoryColor', {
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
    colorId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      field: 'color_id',
      references: {
        model: 'manicure_colors',
        key: 'color_id',
      },
      onDelete: 'CASCADE',
    },
  }, {
    tableName: 'history_colors',
    timestamps: false,
    underscored: true,
  });

  return HistoryColor;
};

