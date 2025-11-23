'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Создаем ENUM тип для ролей
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM ('user', 'moderator', 'admin');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Добавляем поле role в таблицу clients
    await queryInterface.addColumn('clients', 'role', {
      type: Sequelize.ENUM('user', 'moderator', 'admin'),
      defaultValue: 'user',
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('clients', 'role');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS user_role CASCADE;');
  }
};

