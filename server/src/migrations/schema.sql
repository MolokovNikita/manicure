-- ENUM ТИПЫ

CREATE TYPE color_temperature AS ENUM ('warm', 'cold', 'neutral');

CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard', 'expert');

CREATE TYPE notification_type AS ENUM ('reminder', 'new_design', 'achievement', 'system', 'moderation');

CREATE TYPE notification_status AS ENUM ('unread', 'read', 'archived');

CREATE TYPE favorite_category AS ENUM ('liked', 'want_to_try', 'inspiration');

CREATE TYPE moderation_status AS ENUM ('pending', 'approved', 'rejected', 'flagged');

CREATE TYPE content_source AS ENUM ('admin', 'user', 'scraped', 'imported');

CREATE TYPE hand_position AS ENUM ('palm_forward', 'palm_back', 'side', 'fist', 'relaxed');

-- ОСНОВНЫЕ ТАБЛИЦЫ ПОЛЬЗОВАТЕЛЕЙ

-- Таблица 1: CLIENTS
CREATE TABLE clients (
    client_id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password_hash VARCHAR(255),
    date_of_birth DATE,
    registration_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    avatar_url TEXT,
    preferred_color_temperature color_temperature,
    bio TEXT,
    total_designs_added INT DEFAULT 0,
    reputation_score INT DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 2: PROFILE_SETTINGS
CREATE TABLE profile_settings (
    setting_id SERIAL PRIMARY KEY,
    client_id INT UNIQUE NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    notifications_enabled BOOLEAN DEFAULT TRUE,
    reminder_frequency_days INT DEFAULT 21,
    gallery_is_public BOOLEAN DEFAULT FALSE,
    preferred_nail_length VARCHAR(20),
    allow_design_suggestions BOOLEAN DEFAULT TRUE,
    auto_tag_uploads BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- СПРАВОЧНИКИ (REFERENCES)

-- Таблица 3: NAIL_SHAPES
CREATE TABLE nail_shapes (
    shape_id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    preview_photo_url TEXT,
    popularity_score INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 4: TECHNIQUES
CREATE TABLE techniques (
    technique_id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    difficulty difficulty_level DEFAULT 'medium',
    average_time_minutes INT,
    preview_photo_url TEXT,
    video_tutorial_url TEXT,
    popularity_score INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 5: MANICURE_COLORS
CREATE TABLE manicure_colors (
    color_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    hex_code VARCHAR(7) NOT NULL,
    color_temperature color_temperature DEFAULT 'neutral',
    brand VARCHAR(100),
    collection VARCHAR(100),
    is_popular BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 6: MATERIALS
CREATE TABLE materials (
    material_id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    brand VARCHAR(100),
    type VARCHAR(50),
    description TEXT,
    price DECIMAL(10, 2),
    where_to_buy TEXT,
    photo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 7: DESIGN_TAGS
CREATE TABLE design_tags (
    tag_id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    category VARCHAR(50),
    description TEXT,
    usage_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- КАТАЛОГ ДИЗАЙНОВ

-- Таблица 8: DESIGNS
CREATE TABLE designs (
    design_id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    difficulty difficulty_level DEFAULT 'medium',
    popularity_score INT DEFAULT 0,
    preview_photo_url TEXT NOT NULL,
    source content_source DEFAULT 'admin',
    original_author_id INT REFERENCES clients(client_id) ON DELETE SET NULL,
    is_featured BOOLEAN DEFAULT FALSE,
    view_count INT DEFAULT 0,
    like_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 9: DESIGN_PHOTOS
CREATE TABLE design_photos (
    photo_id SERIAL PRIMARY KEY,
    design_id INT NOT NULL REFERENCES designs(design_id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    display_order INT DEFAULT 0,
    description TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 10: DESIGN_TECHNIQUES_MAP
CREATE TABLE design_techniques_map (
    design_id INT REFERENCES designs(design_id) ON DELETE CASCADE,
    technique_id INT REFERENCES techniques(technique_id) ON DELETE CASCADE,
    is_primary BOOLEAN DEFAULT FALSE,
    PRIMARY KEY (design_id, technique_id)
);

-- Таблица 11: DESIGN_COLORS
CREATE TABLE design_colors (
    design_id INT REFERENCES designs(design_id) ON DELETE CASCADE,
    color_id INT REFERENCES manicure_colors(color_id) ON DELETE CASCADE,
    is_primary BOOLEAN DEFAULT FALSE,
    coverage_percentage INT,
    PRIMARY KEY (design_id, color_id)
);

-- Таблица 12: DESIGN_MATERIALS
CREATE TABLE design_materials (
    design_id INT REFERENCES designs(design_id) ON DELETE CASCADE,
    material_id INT REFERENCES materials(material_id) ON DELETE CASCADE,
    quantity VARCHAR(50),
    is_optional BOOLEAN DEFAULT FALSE,
    PRIMARY KEY (design_id, material_id)
);

-- Таблица 13: DESIGN_TAGS_MAP
CREATE TABLE design_tags_map (
    design_id INT REFERENCES designs(design_id) ON DELETE CASCADE,
    tag_id INT REFERENCES design_tags(tag_id) ON DELETE CASCADE,
    PRIMARY KEY (design_id, tag_id)
);

-- ПОЛЬЗОВАТЕЛЬСКИЙ КОНТЕНТ (UGC)

-- Таблица 14: USER_SUBMITTED_DESIGNS
CREATE TABLE user_submitted_designs (
    submission_id SERIAL PRIMARY KEY,
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    difficulty difficulty_level DEFAULT 'medium',
    status moderation_status DEFAULT 'pending',
    moderation_notes TEXT,
    auto_flags TEXT[],
    confidence_score DECIMAL(3, 2),
    approved_design_id INT REFERENCES designs(design_id) ON DELETE SET NULL,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMPTZ,
    reviewed_by INT REFERENCES clients(client_id) ON DELETE SET NULL
);

-- Таблица 15: USER_DESIGN_PHOTOS
CREATE TABLE user_design_photos (
    photo_id SERIAL PRIMARY KEY,
    submission_id INT NOT NULL REFERENCES user_submitted_designs(submission_id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    file_size_kb INT,
    width INT,
    height INT,
    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 16: USER_DESIGN_METADATA
CREATE TABLE user_design_metadata (
    submission_id INT PRIMARY KEY REFERENCES user_submitted_designs(submission_id) ON DELETE CASCADE,
    shape_id INT REFERENCES nail_shapes(shape_id) ON DELETE SET NULL,
    technique_ids INT[],
    color_ids INT[],
    tag_ids INT[],
    material_ids INT[]
);

-- Таблица 17: DESIGN_REPORTS
CREATE TABLE design_reports (
    report_id SERIAL PRIMARY KEY,
    design_id INT REFERENCES designs(design_id) ON DELETE CASCADE,
    submission_id INT REFERENCES user_submitted_designs(submission_id) ON DELETE CASCADE,
    reported_by INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    reason VARCHAR(100),
    description TEXT,
    status VARCHAR(20) DEFAULT 'pending',
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CHECK (design_id IS NOT NULL OR submission_id IS NOT NULL)
);

-- ИСТОРИЯ И АКТИВНОСТЬ ПОЛЬЗОВАТЕЛЕЙ

-- Таблица 18: MANICURE_HISTORY
CREATE TABLE manicure_history (
    history_id SERIAL PRIMARY KEY,
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    design_id INT REFERENCES designs(design_id) ON DELETE SET NULL,
    shape_id INT REFERENCES nail_shapes(shape_id) ON DELETE SET NULL,
    date_done DATE NOT NULL,
    duration_days INT,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    notes TEXT,
    main_photo_url TEXT,
    was_successful BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 19: HISTORY_TECHNIQUES
CREATE TABLE history_techniques (
    history_id INT REFERENCES manicure_history(history_id) ON DELETE CASCADE,
    technique_id INT REFERENCES techniques(technique_id) ON DELETE CASCADE,
    PRIMARY KEY (history_id, technique_id)
);

-- Таблица 20: HISTORY_COLORS
CREATE TABLE history_colors (
    history_id INT REFERENCES manicure_history(history_id) ON DELETE CASCADE,
    color_id INT REFERENCES manicure_colors(color_id) ON DELETE CASCADE,
    PRIMARY KEY (history_id, color_id)
);

-- Таблица 21: GALLERY_PHOTOS
CREATE TABLE gallery_photos (
    photo_id SERIAL PRIMARY KEY,
    history_id INT NOT NULL REFERENCES manicure_history(history_id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    description TEXT,
    display_order INT DEFAULT 0,
    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 22: COMMENTS
CREATE TABLE comments (
    comment_id SERIAL PRIMARY KEY,
    history_id INT NOT NULL REFERENCES manicure_history(history_id) ON DELETE CASCADE,
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 23: FAVORITES
CREATE TABLE favorites (
    favorite_id SERIAL PRIMARY KEY,
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    design_id INT NOT NULL REFERENCES designs(design_id) ON DELETE CASCADE,
    category favorite_category DEFAULT 'liked',
    notes TEXT,
    added_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(client_id, design_id)
);

-- Таблица 24: DESIGN_VIEWS
CREATE TABLE design_views (
    view_id SERIAL PRIMARY KEY,
    design_id INT NOT NULL REFERENCES designs(design_id) ON DELETE CASCADE,
    client_id INT REFERENCES clients(client_id) ON DELETE SET NULL,
    session_id VARCHAR(100),
    ip_address INET,
    viewed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 25: DESIGN_LIKES
CREATE TABLE design_likes (
    like_id SERIAL PRIMARY KEY,
    design_id INT NOT NULL REFERENCES designs(design_id) ON DELETE CASCADE,
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(design_id, client_id)
);

-- ВИРТУАЛЬНАЯ ПРИМЕРКА (AR TRY-ON)

-- Таблица 26: HAND_PHOTOS
CREATE TABLE hand_photos (
    hand_photo_id SERIAL PRIMARY KEY,
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    hand_position hand_position DEFAULT 'palm_forward',
    lighting_condition VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    skin_tone_hex VARCHAR(7),
    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 27: VIRTUAL_TRY_ON
CREATE TABLE virtual_try_on (
    try_on_id SERIAL PRIMARY KEY,
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    design_id INT NOT NULL REFERENCES designs(design_id) ON DELETE CASCADE,
    hand_photo_id INT NOT NULL REFERENCES hand_photos(hand_photo_id) ON DELETE CASCADE,
    result_photo_url TEXT NOT NULL,
    processing_time_ms INT,
    client_rating INT CHECK (client_rating >= 1 AND client_rating <= 5),
    notes TEXT,
    saved_to_history BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ГЕЙМИФИКАЦИЯ И ДОСТИЖЕНИЯ

-- Таблица 28: ACHIEVEMENTS
CREATE TABLE achievements (
    achievement_id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    icon_url TEXT,
    criteria_type VARCHAR(50),
    criteria_value INT,
    points INT DEFAULT 0,
    rarity VARCHAR(20) DEFAULT 'common',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Таблица 29: CLIENT_ACHIEVEMENTS
CREATE TABLE client_achievements (
    client_id INT REFERENCES clients(client_id) ON DELETE CASCADE,
    achievement_id INT REFERENCES achievements(achievement_id) ON DELETE CASCADE,
    earned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    progress_value INT,
    is_displayed BOOLEAN DEFAULT TRUE,
    PRIMARY KEY (client_id, achievement_id)
);

-- УВЕДОМЛЕНИЯ

-- Таблица 30: NOTIFICATIONS
CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,
    client_id INT NOT NULL REFERENCES clients(client_id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT,
    status notification_status DEFAULT 'unread',
    related_design_id INT REFERENCES designs(design_id) ON DELETE SET NULL,
    related_submission_id INT REFERENCES user_submitted_designs(submission_id) ON DELETE SET NULL,
    action_url TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMPTZ
);

-- ИНДЕКСЫ ДЛЯ ПРОИЗВОДИТЕЛЬНОСТИ

CREATE INDEX idx_designs_popularity ON designs(popularity_score DESC);
CREATE INDEX idx_designs_source ON designs(source);
CREATE INDEX idx_designs_featured ON designs(is_featured) WHERE is_featured = TRUE;
CREATE INDEX idx_design_tags_map_tag ON design_tags_map(tag_id);
CREATE INDEX idx_design_tags_map_design ON design_tags_map(design_id);
CREATE INDEX idx_design_colors_color ON design_colors(color_id);
CREATE INDEX idx_design_techniques_technique ON design_techniques_map(technique_id);

CREATE INDEX idx_manicure_history_client ON manicure_history(client_id);
CREATE INDEX idx_manicure_history_date ON manicure_history(date_done DESC);
CREATE INDEX idx_manicure_history_rating ON manicure_history(rating DESC);
CREATE INDEX idx_gallery_photos_history ON gallery_photos(history_id);
CREATE INDEX idx_comments_history ON comments(history_id);

CREATE INDEX idx_user_submitted_status ON user_submitted_designs(status);
CREATE INDEX idx_user_submitted_client ON user_submitted_designs(client_id);
CREATE INDEX idx_user_submitted_date ON user_submitted_designs(submitted_at DESC);
CREATE INDEX idx_design_reports_status ON design_reports(status);

CREATE INDEX idx_favorites_client ON favorites(client_id);
CREATE INDEX idx_favorites_design ON favorites(design_id);
CREATE INDEX idx_design_views_design ON design_views(design_id);
CREATE INDEX idx_design_likes_design ON design_likes(design_id);
CREATE INDEX idx_design_likes_client ON design_likes(client_id);

CREATE INDEX idx_virtual_try_on_client ON virtual_try_on(client_id);
CREATE INDEX idx_virtual_try_on_design ON virtual_try_on(design_id);
CREATE INDEX idx_hand_photos_client_active ON hand_photos(client_id, is_active) WHERE is_active = TRUE;

CREATE INDEX idx_notifications_client_status ON notifications(client_id, status) WHERE status = 'unread';
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);

CREATE INDEX idx_client_achievements_client ON client_achievements(client_id);
CREATE INDEX idx_clients_reputation ON clients(reputation_score DESC);

-- ТРИГГЕРЫ И ФУНКЦИИ

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_clients_updated_at 
    BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_designs_updated_at 
    BEFORE UPDATE ON designs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_manicure_history_updated_at 
    BEFORE UPDATE ON manicure_history
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profile_settings_updated_at 
    BEFORE UPDATE ON profile_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at 
    BEFORE UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE FUNCTION update_design_popularity()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE designs 
    SET popularity_score = (view_count * 1) + (like_count * 5)
    WHERE design_id = NEW.design_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_popularity_on_view
    AFTER INSERT ON design_views
    FOR EACH ROW EXECUTE FUNCTION update_design_popularity();

CREATE TRIGGER update_popularity_on_like
    AFTER INSERT ON design_likes
    FOR EACH ROW EXECUTE FUNCTION update_design_popularity();

CREATE OR REPLACE FUNCTION increment_design_counters()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_TABLE_NAME = 'design_views' THEN
        UPDATE designs SET view_count = view_count + 1 WHERE design_id = NEW.design_id;
    ELSIF TG_TABLE_NAME = 'design_likes' THEN
        UPDATE designs SET like_count = like_count + 1 WHERE design_id = NEW.design_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER increment_view_count
    AFTER INSERT ON design_views
    FOR EACH ROW EXECUTE FUNCTION increment_design_counters();

CREATE TRIGGER increment_like_count
    AFTER INSERT ON design_likes
    FOR EACH ROW EXECUTE FUNCTION increment_design_counters();

CREATE OR REPLACE FUNCTION create_default_profile_settings()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profile_settings (client_id) VALUES (NEW.client_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_profile_settings_on_register
    AFTER INSERT ON clients
    FOR EACH ROW EXECUTE FUNCTION create_default_profile_settings();

