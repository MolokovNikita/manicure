'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Проверяем, существует ли колонка
    const tableDescription = await queryInterface.describeTable('clients');
    
    if (!tableDescription.password_hash) {
      await queryInterface.addColumn('clients', 'password_hash', {
        type: Sequelize.STRING(255),
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('clients', 'password_hash');
  }
};

