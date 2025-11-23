'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('design_comments', {
      comment_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      design_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'designs',
          key: 'design_id',
        },
        onDelete: 'CASCADE',
      },
      client_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'clients',
          key: 'client_id',
        },
        onDelete: 'CASCADE',
      },
      content: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      parent_comment_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'design_comments',
          key: 'comment_id',
        },
        onDelete: 'CASCADE',
        allowNull: true,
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

    // Индексы для быстрого поиска
    await queryInterface.addIndex('design_comments', ['design_id'], {
      name: 'idx_design_comments_design',
    });
    await queryInterface.addIndex('design_comments', ['client_id'], {
      name: 'idx_design_comments_client',
    });
    await queryInterface.addIndex('design_comments', ['parent_comment_id'], {
      name: 'idx_design_comments_parent',
    });
    await queryInterface.addIndex('design_comments', ['created_at'], {
      name: 'idx_design_comments_created',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('design_comments');
  }
};

