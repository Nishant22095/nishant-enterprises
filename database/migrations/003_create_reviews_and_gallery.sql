-- ========================================
-- Migration 003
-- Create Reviews and Gallery Tables
-- ========================================

CREATE TABLE reviews (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    customer_id BIGINT
        REFERENCES customers(id) ON DELETE SET NULL,

    service_id BIGINT
        REFERENCES services(id) ON DELETE RESTRICT,

    reviewer_name VARCHAR(150) NOT NULL,

    rating SMALLINT NOT NULL
        CHECK (rating BETWEEN 1 AND 5),

    comment TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'approved',
            'rejected'
        )),

    moderated_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE gallery (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    service_id BIGINT NOT NULL
        REFERENCES services(id) ON DELETE RESTRICT,

    title VARCHAR(150),
    alt_text VARCHAR(255) NOT NULL,
    description TEXT,

    image_url TEXT NOT NULL,
    public_id VARCHAR(500) UNIQUE,

    storage_provider VARCHAR(20) NOT NULL DEFAULT 'cloudinary'
        CHECK (storage_provider IN (
            'local',
            'cloudinary'
        )),

    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    sort_order INTEGER NOT NULL DEFAULT 0
        CHECK (sort_order >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        (storage_provider = 'cloudinary' AND public_id IS NOT NULL)
        OR
        (storage_provider = 'local' AND public_id IS NULL)
    )
);