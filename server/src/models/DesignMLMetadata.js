module.exports = (sequelize, DataTypes) => {
  const DesignMLMetadata = sequelize.define('DesignMLMetadata', {
    metadataId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'metadata_id',
    },
    designId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      field: 'design_id',
      references: {
        model: 'designs',
        key: 'design_id',
      },
      onDelete: 'CASCADE',
    },
    // ML признаки в JSONB
    features: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },
    // Сегментация ногтей
    segmentation: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },
    // Извлеченные цвета
    extractedColors: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
    // Предсказанные техники
    predictedTechniques: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
    // Уровень уверенности модели
    confidence: {
      type: DataTypes.DECIMAL(3, 2),
      defaultValue: 0.0,
    },
    // Путь к обученной модели
    modelPath: {
      type: DataTypes.TEXT,
    },
    // Точность модели
    modelAccuracy: {
      type: DataTypes.DECIMAL(5, 4),
    },
    // Статус обработки
    processingStatus: {
      type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed'),
      defaultValue: 'pending',
    },
    // Ошибки обработки
    processingError: {
      type: DataTypes.TEXT,
    },
    processedAt: {
      type: DataTypes.DATE,
      field: 'processed_at',
    },
    trainedAt: {
      type: DataTypes.DATE,
      field: 'trained_at',
    },
  }, {
    tableName: 'design_ml_metadata',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
  });

  DesignMLMetadata.associate = (models) => {
    DesignMLMetadata.belongsTo(models.Design, {
      foreignKey: 'design_id',
      as: 'design',
    });
  };

  return DesignMLMetadata;
};

