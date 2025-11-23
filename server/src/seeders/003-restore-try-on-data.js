'use strict';

const fs = require('fs');
const path = require('path');

module.exports = {
  async up(queryInterface, Sequelize) {
    // Ищем последний бэкап try-on данных
    const backupDir = path.join(__dirname, '../../backups');
    
    if (!fs.existsSync(backupDir)) {
      console.log('No backup directory found, skipping try-on data restoration');
      return;
    }

    // Находим все файлы бэкапа try-on
    const backupFiles = fs.readdirSync(backupDir)
      .filter(file => file.startsWith('try-on-backup-') && file.endsWith('.json'))
      .sort()
      .reverse(); // Берем самый последний

    if (backupFiles.length === 0) {
      console.log('No try-on backup files found, skipping restoration');
      return;
    }

    const latestBackup = path.join(backupDir, backupFiles[0]);
    console.log(`Restoring try-on data from: ${latestBackup}`);

    try {
      const backupData = JSON.parse(fs.readFileSync(latestBackup, 'utf8'));

      // Проверяем, существуют ли таблицы
      const [tablesExist] = await queryInterface.sequelize.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('hand_photos', 'virtual_try_on')
      `);

      const existingTables = tablesExist.map(t => t.table_name);

      if (!existingTables.includes('hand_photos') || !existingTables.includes('virtual_try_on')) {
        console.log('Try-on tables do not exist, skipping data restoration');
        return;
      }

      // Восстанавливаем hand_photos
      if (backupData.hand_photos && backupData.hand_photos.length > 0) {
        // Проверяем, какие записи уже существуют
        const existingHandPhotos = await queryInterface.sequelize.query(
          'SELECT hand_photo_id FROM hand_photos',
          { type: Sequelize.QueryTypes.SELECT }
        );
        const existingIds = new Set(existingHandPhotos.map(h => h.hand_photo_id));

        const newHandPhotos = backupData.hand_photos.filter(h => !existingIds.has(h.hand_photo_id));
        
        if (newHandPhotos.length > 0) {
          await queryInterface.bulkInsert('hand_photos', newHandPhotos.map(photo => ({
            hand_photo_id: photo.hand_photo_id,
            client_id: photo.client_id,
            photo_url: photo.photo_url,
            hand_position: photo.hand_position,
            lighting_condition: photo.lighting_condition,
            is_active: photo.is_active,
            skin_tone_hex: photo.skin_tone_hex,
            uploaded_at: photo.uploaded_at || new Date(),
          })), {
            ignoreDuplicates: true,
          });
          console.log(`Restored ${newHandPhotos.length} hand photos`);
        }
      }

      // Восстанавливаем virtual_try_on
      if (backupData.virtual_try_on && backupData.virtual_try_on.length > 0) {
        // Проверяем, какие записи уже существуют
        const existingTryOns = await queryInterface.sequelize.query(
          'SELECT try_on_id FROM virtual_try_on',
          { type: Sequelize.QueryTypes.SELECT }
        );
        const existingIds = new Set(existingTryOns.map(t => t.try_on_id));

        const newTryOns = backupData.virtual_try_on.filter(t => !existingIds.has(t.try_on_id));
        
        if (newTryOns.length > 0) {
          await queryInterface.bulkInsert('virtual_try_on', newTryOns.map(tryOn => ({
            try_on_id: tryOn.try_on_id,
            client_id: tryOn.client_id,
            design_id: tryOn.design_id,
            hand_photo_id: tryOn.hand_photo_id,
            result_photo_url: tryOn.result_photo_url,
            processing_time_ms: tryOn.processing_time_ms,
            client_rating: tryOn.client_rating,
            notes: tryOn.notes,
            saved_to_history: tryOn.saved_to_history || false,
            created_at: tryOn.created_at || new Date(),
          })), {
            ignoreDuplicates: true,
          });
          console.log(`Restored ${newTryOns.length} virtual try-on records`);
        }
      }

      console.log('Try-on data restoration completed');
    } catch (error) {
      console.error('Error restoring try-on data:', error);
      // Не прерываем выполнение, так как это не критично
    }
  },

  async down(queryInterface, Sequelize) {
    // При откате просто удаляем данные (таблицы уже будут удалены миграцией)
    console.log('Try-on data seeder down: tables should be removed by migration');
  }
};

