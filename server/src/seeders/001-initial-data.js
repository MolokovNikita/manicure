'use strict';

const bcrypt = require('bcrypt');

module.exports = {
  async up(queryInterface, Sequelize) {
    // Создание администратора по умолчанию
    const adminPasswordHash = await bcrypt.hash('admin', 10);
    const adminEmail = 'admin@admin.com';
    
    // Проверяем, существует ли уже админ
    const [existingAdmin] = await queryInterface.sequelize.query(
      "SELECT client_id FROM clients WHERE email = :email LIMIT 1",
      { 
        replacements: { email: adminEmail },
        type: Sequelize.QueryTypes.SELECT 
      }
    );

    if (!existingAdmin) {
      await queryInterface.bulkInsert('clients', [
        {
          first_name: 'Admin',
          last_name: 'User',
          email: adminEmail,
          password_hash: adminPasswordHash,
          role: 'admin',
          is_verified: true,
          registration_date: new Date(),
          created_at: new Date(),
          updated_at: new Date(),
        }
      ]);
      // ProfileSetting создается автоматически через триггер create_profile_settings_on_register
    }

    // Формы ногтей
    await queryInterface.bulkInsert('nail_shapes', [
      { name: 'Овал', description: 'Классическая овальная форма', popularity_score: 100 },
      { name: 'Миндаль', description: 'Элегантная миндалевидная форма', popularity_score: 90 },
      { name: 'Квадрат', description: 'Прямоугольная форма с острыми углами', popularity_score: 80 },
      { name: 'Скругленный квадрат', description: 'Квадрат со скругленными углами', popularity_score: 85 },
      { name: 'Стилет', description: 'Длинная заостренная форма', popularity_score: 70 },
      { name: 'Балерина', description: 'Квадрат с заостренным кончиком', popularity_score: 75 },
    ]);

    // Техники
    await queryInterface.bulkInsert('techniques', [
      { name: 'Френч', description: 'Классический французский маникюр', difficulty: 'easy', popularity_score: 100 },
      { name: 'Омбре', description: 'Плавный переход цвета', difficulty: 'medium', popularity_score: 95 },
      { name: 'Стемпинг', description: 'Наклейка узоров', difficulty: 'easy', popularity_score: 85 },
      { name: 'Градиент', description: 'Переход между цветами', difficulty: 'medium', popularity_score: 90 },
      { name: 'Мрамор', description: 'Мраморный эффект', difficulty: 'hard', popularity_score: 80 },
      { name: 'Фольга', description: 'Использование фольги', difficulty: 'medium', popularity_score: 75 },
      { name: 'Втирка', description: 'Втирка пигмента', difficulty: 'hard', popularity_score: 70 },
      { name: 'Акварель', description: 'Акварельный эффект', difficulty: 'expert', popularity_score: 65 },
    ]);

    // Цвета
    await queryInterface.bulkInsert('manicure_colors', [
      { name: 'Классический красный', hex_code: '#DC143C', color_temperature: 'warm', is_popular: true },
      { name: 'Нежный розовый', hex_code: '#FFB6C1', color_temperature: 'warm', is_popular: true },
      { name: 'Глубокий синий', hex_code: '#00008B', color_temperature: 'cold', is_popular: true },
      { name: 'Изумрудный', hex_code: '#50C878', color_temperature: 'cold', is_popular: false },
      { name: 'Бежевый', hex_code: '#F5F5DC', color_temperature: 'neutral', is_popular: true },
      { name: 'Черный', hex_code: '#000000', color_temperature: 'neutral', is_popular: true },
      { name: 'Белый', hex_code: '#FFFFFF', color_temperature: 'neutral', is_popular: true },
      { name: 'Коралловый', hex_code: '#FF7F50', color_temperature: 'warm', is_popular: true },
      { name: 'Лавандовый', hex_code: '#E6E6FA', color_temperature: 'cold', is_popular: false },
      { name: 'Золотой', hex_code: '#FFD700', color_temperature: 'warm', is_popular: true },
    ]);

    // Теги
    await queryInterface.bulkInsert('design_tags', [
      { name: 'Лето', category: 'сезон', usage_count: 0 },
      { name: 'Зима', category: 'сезон', usage_count: 0 },
      { name: 'Весна', category: 'сезон', usage_count: 0 },
      { name: 'Осень', category: 'сезон', usage_count: 0 },
      { name: 'Свадьба', category: 'событие', usage_count: 0 },
      { name: 'Праздник', category: 'событие', usage_count: 0 },
      { name: 'Повседневный', category: 'стиль', usage_count: 0 },
      { name: 'Вечерний', category: 'стиль', usage_count: 0 },
      { name: 'Минимализм', category: 'стиль', usage_count: 0 },
      { name: 'Гламур', category: 'стиль', usage_count: 0 },
    ]);

    // Достижения
    await queryInterface.bulkInsert('achievements', [
      { name: 'Первый шаг', description: 'Добавьте первую запись в историю', criteria_type: 'history_count', criteria_value: 1, points: 10, rarity: 'common' },
      { name: 'Коллекционер', description: '10 записей в истории', criteria_type: 'history_count', criteria_value: 10, points: 50, rarity: 'uncommon' },
      { name: 'Мастер маникюра', description: '50 записей в истории', criteria_type: 'history_count', criteria_value: 50, points: 200, rarity: 'rare' },
      { name: 'Творец', description: 'Загрузите свой первый дизайн', criteria_type: 'ugc_count', criteria_value: 1, points: 25, rarity: 'common' },
      { name: 'Дизайнер', description: '5 одобренных дизайнов', criteria_type: 'ugc_approved', criteria_value: 5, points: 100, rarity: 'uncommon' },
      { name: 'Популярный', description: 'Получите 100 лайков на ваших дизайнах', criteria_type: 'likes_received', criteria_value: 100, points: 150, rarity: 'rare' },
    ]);
  },

  async down(queryInterface, Sequelize) {
    // Удаляем админа, если он был создан через сидер
    // ProfileSetting удалится автоматически через CASCADE
    const adminEmail = 'admin@admin.com';
    await queryInterface.sequelize.query(
      "DELETE FROM clients WHERE email = :email",
      { 
        replacements: { email: adminEmail },
        type: Sequelize.QueryTypes.DELETE 
      }
    );
    
    await queryInterface.bulkDelete('achievements', null, {});
    await queryInterface.bulkDelete('design_tags', null, {});
    await queryInterface.bulkDelete('manicure_colors', null, {});
    await queryInterface.bulkDelete('techniques', null, {});
    await queryInterface.bulkDelete('nail_shapes', null, {});
  }
};

