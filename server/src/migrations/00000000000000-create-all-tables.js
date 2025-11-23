'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Создание ENUM типов
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE color_temperature AS ENUM ('warm', 'cold', 'neutral');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard', 'expert');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE notification_type AS ENUM ('reminder', 'new_design', 'achievement', 'system', 'moderation');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE notification_status AS ENUM ('unread', 'read', 'archived');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE favorite_category AS ENUM ('liked', 'want_to_try', 'inspiration');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE moderation_status AS ENUM ('pending', 'approved', 'rejected', 'flagged');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE content_source AS ENUM ('admin', 'user', 'scraped', 'imported');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE hand_position AS ENUM ('palm_forward', 'palm_back', 'side', 'fist', 'relaxed');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Таблица CLIENTS
    await queryInterface.createTable('clients', {
      client_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      first_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      last_name: {
        type: Sequelize.STRING(100),
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      phone: {
        type: Sequelize.STRING(20),
      },
      password_hash: {
        type: Sequelize.STRING(255),
      },
      date_of_birth: {
        type: Sequelize.DATEONLY,
      },
      registration_date: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      avatar_url: {
        type: Sequelize.TEXT,
      },
      preferred_color_temperature: {
        type: Sequelize.ENUM('warm', 'cold', 'neutral'),
      },
      bio: {
        type: Sequelize.TEXT,
      },
      total_designs_added: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      reputation_score: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      is_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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

    // Остальные таблицы создаются через Sequelize sync или отдельными миграциями
    // Для упрощения используем sync: false и создадим через отдельные миграции
  },

  async down(queryInterface, Sequelize) {
    // Удаление таблиц в обратном порядке
    await queryInterface.dropTable('clients');
    
    // Удаление ENUM типов
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS hand_position CASCADE;');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS content_source CASCADE;');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS moderation_status CASCADE;');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS favorite_category CASCADE;');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS notification_status CASCADE;');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS notification_type CASCADE;');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS difficulty_level CASCADE;');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS color_temperature CASCADE;');
  }
};

