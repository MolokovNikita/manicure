/**
 * Утилита для добавления поля password_hash в таблицу clients
 * Использование: node src/utils/fixPasswordHash.js
 */

const sequelize = require('../db');

async function fixPasswordHash() {
  try {
    await sequelize.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 
          FROM information_schema.columns 
          WHERE table_name = 'clients' 
          AND column_name = 'password_hash'
        ) THEN
          ALTER TABLE clients ADD COLUMN password_hash VARCHAR(255);
        END IF;
      END $$;
    `);
    
    console.log('✓ Поле password_hash добавлено или уже существует');
    process.exit(0);
  } catch (error) {
    console.error('Ошибка при добавлении поля password_hash:', error);
    process.exit(1);
  }
}

fixPasswordHash();

