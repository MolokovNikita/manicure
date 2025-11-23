'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Создаем ENUM для статуса обработки
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE processing_status AS ENUM ('pending', 'processing', 'completed', 'failed');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Создаем таблицу для ML метаданных
    await queryInterface.createTable('design_ml_metadata', {
      metadata_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      design_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: {
          model: 'designs',
          key: 'design_id',
        },
        onDelete: 'CASCADE',
      },
      features: {
        type: Sequelize.JSONB,
        defaultValue: {},
      },
      segmentation: {
        type: Sequelize.JSONB,
        defaultValue: {},
      },
      extracted_colors: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      predicted_techniques: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      confidence: {
        type: Sequelize.DECIMAL(3, 2),
        defaultValue: 0.0,
      },
      model_path: {
        type: Sequelize.TEXT,
      },
      model_accuracy: {
        type: Sequelize.DECIMAL(5, 4),
      },
      processing_status: {
        type: Sequelize.ENUM('pending', 'processing', 'completed', 'failed'),
        defaultValue: 'pending',
      },
      processing_error: {
        type: Sequelize.TEXT,
      },
      processed_at: {
        type: Sequelize.DATE,
      },
      trained_at: {
        type: Sequelize.DATE,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    // Создаем индексы
    await queryInterface.addIndex('design_ml_metadata', ['design_id'], {
      unique: true,
      name: 'design_ml_metadata_design_id_unique',
    });
    await queryInterface.addIndex('design_ml_metadata', ['processing_status']);
    await queryInterface.addIndex('design_ml_metadata', ['confidence']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('design_ml_metadata');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS processing_status;');
  }
};

