'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Сначала сохраняем данные в JSON файл для последующего восстановления через seeder
    const fs = require('fs');
    const path = require('path');
    const backupDir = path.join(__dirname, '../../backups');
    
    // Создаем директорию для бэкапа, если её нет
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    try {
      // Экспортируем данные из virtual_try_on
      const virtualTryOnData = await queryInterface.sequelize.query(
        'SELECT * FROM virtual_try_on ORDER BY try_on_id',
        { type: Sequelize.QueryTypes.SELECT }
      );

      // Экспортируем данные из hand_photos
      const handPhotosData = await queryInterface.sequelize.query(
        'SELECT * FROM hand_photos ORDER BY hand_photo_id',
        { type: Sequelize.QueryTypes.SELECT }
      );

      // Сохраняем данные в JSON файл
      const backupData = {
        virtual_try_on: Array.isArray(virtualTryOnData) ? virtualTryOnData : [],
        hand_photos: Array.isArray(handPhotosData) ? handPhotosData : [],
        exported_at: new Date().toISOString(),
      };

      const backupFileName = `try-on-backup-${Date.now()}.json`;
      const backupFilePath = path.join(backupDir, backupFileName);
      fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), 'utf8');
      console.log(`Try-on data backed up to: ${backupFilePath}`);
    } catch (error) {
      console.warn('Could not backup try-on data (tables might not exist):', error.message);
    }

    // Удаляем таблицы с CASCADE для удаления всех зависимостей
    // Сначала удаляем индексы и ограничения, затем таблицы
    try {
      // Удаляем индексы, если они существуют
      await queryInterface.sequelize.query(`
        DROP INDEX IF EXISTS idx_virtual_try_on_client;
        DROP INDEX IF EXISTS idx_virtual_try_on_design;
        DROP INDEX IF EXISTS idx_hand_photos_client_active;
      `).catch(() => {}); // Игнорируем ошибки, если индексы не существуют
    } catch (err) {
      // Игнорируем ошибки при удалении индексов
    }

    // Удаляем таблицы с CASCADE
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS virtual_try_on CASCADE;
    `).catch(err => {
      console.warn('Could not drop table virtual_try_on:', err.message);
    });

    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS hand_photos CASCADE;
    `).catch(err => {
      console.warn('Could not drop table hand_photos:', err.message);
    });

    // Удаляем ENUM тип hand_position, если он больше не используется
    // Проверяем, используется ли он где-то еще
    await queryInterface.sequelize.query(`
      DO $$ 
      BEGIN
        -- Проверяем, используется ли тип в других таблицах
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE udt_name = 'hand_position'
        ) THEN
          DROP TYPE IF EXISTS hand_position CASCADE;
        END IF;
      END $$;
    `).catch(err => {
      console.warn('Could not drop hand_position enum:', err.message);
    });
  },

  async down(queryInterface, Sequelize) {
    // Восстановление ENUM типа
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE hand_position AS ENUM ('palm_forward', 'palm_back', 'side', 'fist', 'relaxed');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Восстановление таблицы hand_photos
    await queryInterface.createTable('hand_photos', {
      hand_photo_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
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
      photo_url: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      hand_position: {
        type: Sequelize.ENUM('palm_forward', 'palm_back', 'side', 'fist', 'relaxed'),
        defaultValue: 'palm_forward',
      },
      lighting_condition: {
        type: Sequelize.STRING(50),
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      skin_tone_hex: {
        type: Sequelize.STRING(7),
      },
      uploaded_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    // Восстановление таблицы virtual_try_on
    await queryInterface.createTable('virtual_try_on', {
      try_on_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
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
      design_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'designs',
          key: 'design_id',
        },
        onDelete: 'CASCADE',
      },
      hand_photo_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'hand_photos',
          key: 'hand_photo_id',
        },
        onDelete: 'CASCADE',
      },
      result_photo_url: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      processing_time_ms: {
        type: Sequelize.INTEGER,
      },
      client_rating: {
        type: Sequelize.INTEGER,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      saved_to_history: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    // Создание индексов (только если их еще нет)
    try {
      await queryInterface.addIndex('virtual_try_on', ['client_id'], {
        name: 'idx_virtual_try_on_client',
      });
    } catch (err) {
      // Индекс уже существует, игнорируем
    }
    
    try {
      await queryInterface.addIndex('virtual_try_on', ['design_id'], {
        name: 'idx_virtual_try_on_design',
      });
    } catch (err) {
      // Индекс уже существует, игнорируем
    }
    
    try {
      await queryInterface.addIndex('hand_photos', ['client_id', 'is_active'], {
        name: 'idx_hand_photos_client_active',
        where: { is_active: true },
      });
    } catch (err) {
      // Индекс уже существует, игнорируем
    }
  }
};

