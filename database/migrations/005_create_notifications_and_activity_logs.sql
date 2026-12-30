-- ========================================
-- Migration 005
-- Email Notifications and Activity Logs
-- ========================================

CREATE TABLE notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    enquiry_id BIGINT
        REFERENCES enquiries(id) ON DELETE SET NULL,

    booking_id BIGINT
        REFERENCES bookings(id) ON DELETE SET NULL,

    review_id BIGINT
        REFERENCES reviews(id) ON DELETE SET NULL,

    event_type VARCHAR(100) NOT NULL,

    channel VARCHAR(20) NOT NULL DEFAULT 'email'
        CHECK (channel = 'email'),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'sent',
            'failed'
        )),

    attempt_count INTEGER NOT NULL DEFAULT 0
        CHECK (attempt_count >= 0),

    last_error TEXT,
    next_retry_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE activity_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    admin_id BIGINT
        REFERENCES admin_profiles(id) ON DELETE RESTRICT,

    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id BIGINT,

    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(metadata) = 'object'),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);