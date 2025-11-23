'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Добавляем новый тип уведомления 'comment_reply' в ENUM
    await queryInterface.sequelize.query(`
      DO $$ 
      BEGIN
        -- Проверяем, существует ли уже значение в ENUM
        IF NOT EXISTS (
          SELECT 1 FROM pg_enum 
          WHERE enumlabel = 'comment_reply' 
          AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'notification_type')
        ) THEN
          ALTER TYPE notification_type ADD VALUE 'comment_reply';
        END IF;
      END $$;
    `);
  },

  async down(queryInterface, Sequelize) {
    // В PostgreSQL нельзя удалить значение из ENUM напрямую
    // Нужно пересоздать тип, но это может быть сложно если есть данные
    // Оставляем пустым, так как удаление значения из ENUM не рекомендуется
    console.log('Note: Cannot remove enum value in PostgreSQL. Manual migration may be required.');
  }
};

