-- ========================================
-- Migration 004
-- Business Settings and Admin Profiles
-- ========================================

CREATE TABLE business_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1
        CHECK (id = 1),

    business_name VARCHAR(150) NOT NULL,
    tagline VARCHAR(255),

    phone VARCHAR(20),
    alternate_phone VARCHAR(20),
    whatsapp_number VARCHAR(20),
    email VARCHAR(255),

    address TEXT,
    opening_hours TEXT,

    website_url TEXT,
    google_maps_url TEXT,

    social_links JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(social_links) = 'object'),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE admin_profiles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    auth_user_id TEXT NOT NULL UNIQUE,

    full_name VARCHAR(150) NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'admin'
        CHECK (role IN (
            'owner',
            'admin'
        )),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    last_login_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);