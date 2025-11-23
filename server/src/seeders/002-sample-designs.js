'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Получаем ID справочников
    const [shapes] = await queryInterface.sequelize.query(
      "SELECT shape_id FROM nail_shapes LIMIT 1"
    );
    const [techniques] = await queryInterface.sequelize.query(
      "SELECT technique_id FROM techniques LIMIT 5"
    );
    const [colors] = await queryInterface.sequelize.query(
      "SELECT color_id FROM manicure_colors LIMIT 5"
    );
    const [tags] = await queryInterface.sequelize.query(
      "SELECT tag_id FROM design_tags LIMIT 5"
    );

    const shapeId = shapes[0]?.shape_id || 1;
    const techniqueIds = techniques.map(t => t.technique_id);
    const colorIds = colors.map(c => c.color_id);
    const tagIds = tags.map(t => t.tag_id);

    // Создаем примеры дизайнов с уникальными изображениями
    // Используем placeholder сервисы с разными цветами и паттернами
    const designs = [
      {
        name: 'Классический французский маникюр',
        description: 'Элегантный белый френч на натуральной основе - классика на все времена',
        difficulty: 'easy',
        popularity_score: 100,
        preview_photo_url: 'https://via.placeholder.com/400x600/F5F5DC/000000?text=French+Manicure',
        source: 'admin',
        is_featured: true,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Розовый градиент',
        description: 'Нежный переход от светло-розового к темно-розовому',
        difficulty: 'medium',
        popularity_score: 85,
        preview_photo_url: 'https://via.placeholder.com/400x600/FFB6C1/FFFFFF?text=Pink+Gradient',
        source: 'admin',
        is_featured: true,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Золотые акценты',
        description: 'Черная основа с золотыми геометрическими узорами',
        difficulty: 'hard',
        popularity_score: 90,
        preview_photo_url: 'https://via.placeholder.com/400x600/000000/FFD700?text=Gold+Accents',
        source: 'admin',
        is_featured: false,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Мраморный эффект',
        description: 'Современный мраморный дизайн в бело-серых тонах',
        difficulty: 'expert',
        popularity_score: 75,
        preview_photo_url: 'https://via.placeholder.com/400x600/E0E0E0/808080?text=Marble+Effect',
        source: 'admin',
        is_featured: false,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Летний омбре',
        description: 'Яркий переход от кораллового к персиковому',
        difficulty: 'medium',
        popularity_score: 80,
        preview_photo_url: 'https://via.placeholder.com/400x600/FF7F50/FFE4B5?text=Summer+Ombre',
        source: 'admin',
        is_featured: true,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Минималистичный френч',
        description: 'Тонкая белая линия на прозрачной основе',
        difficulty: 'easy',
        popularity_score: 95,
        preview_photo_url: 'https://via.placeholder.com/400x600/FFF8DC/000000?text=Minimal+French',
        source: 'admin',
        is_featured: true,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Звездное небо',
        description: 'Темно-синяя основа с золотыми звездочками',
        difficulty: 'hard',
        popularity_score: 70,
        preview_photo_url: 'https://via.placeholder.com/400x600/00008B/FFD700?text=Starry+Sky',
        source: 'admin',
        is_featured: false,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Цветочный принт',
        description: 'Нежные цветы на белой основе',
        difficulty: 'medium',
        popularity_score: 88,
        preview_photo_url: 'https://via.placeholder.com/400x600/FFFFFF/FF69B4?text=Floral+Print',
        source: 'admin',
        is_featured: false,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Красный классик',
        description: 'Насыщенный красный цвет - вечная классика',
        difficulty: 'easy',
        popularity_score: 92,
        preview_photo_url: 'https://via.placeholder.com/400x600/DC143C/FFFFFF?text=Classic+Red',
        source: 'admin',
        is_featured: true,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Пастельная радуга',
        description: 'Мягкие пастельные цвета в радужной гамме',
        difficulty: 'hard',
        popularity_score: 82,
        preview_photo_url: 'https://via.placeholder.com/400x600/FFE4E1/FFB6C1?text=Pastel+Rainbow',
        source: 'admin',
        is_featured: false,
        view_count: 0,
        like_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ];

    // Вставляем дизайны
    const insertedDesigns = await queryInterface.bulkInsert('designs', designs, {
      returning: true,
    });

    // Создаем связи для каждого дизайна
    for (let i = 0; i < insertedDesigns.length; i++) {
      const designId = insertedDesigns[i].design_id || insertedDesigns[i];

      // Добавляем фото дизайна
      await queryInterface.bulkInsert('design_photos', [
        {
          design_id: designId,
          photo_url: designs[i].preview_photo_url,
          display_order: 0,
          uploaded_at: new Date(),
        },
      ]);

      // Добавляем техники (первые 2-3 техники)
      if (techniqueIds.length > 0) {
        const designTechniques = techniqueIds.slice(0, Math.min(3, techniqueIds.length)).map((techId, idx) => ({
          design_id: designId,
          technique_id: techId,
          is_primary: idx === 0,
        }));
        await queryInterface.bulkInsert('design_techniques_map', designTechniques);
      }

      // Добавляем цвета (первые 2-3 цвета)
      if (colorIds.length > 0) {
        const designColors = colorIds.slice(0, Math.min(3, colorIds.length)).map((colId, idx) => ({
          design_id: designId,
          color_id: colId,
          is_primary: idx === 0,
          coverage_percentage: idx === 0 ? 60 : 40,
        }));
        await queryInterface.bulkInsert('design_colors', designColors);
      }

      // Добавляем теги (первые 2-3 тега)
      if (tagIds.length > 0) {
        const designTags = tagIds.slice(0, Math.min(3, tagIds.length)).map(tagId => ({
          design_id: designId,
          tag_id: tagId,
        }));
        await queryInterface.bulkInsert('design_tags_map', designTags);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    // Удаляем все дизайны и связанные данные
    await queryInterface.bulkDelete('design_tags_map', null, {});
    await queryInterface.bulkDelete('design_colors', null, {});
    await queryInterface.bulkDelete('design_techniques_map', null, {});
    await queryInterface.bulkDelete('design_photos', null, {});
    await queryInterface.bulkDelete('designs', null, {});
  }
};

