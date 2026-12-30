-- ========================================
-- Migration 008
-- Reliable Email Notification Retry
-- ========================================

ALTER TABLE notifications
    ADD COLUMN email_payload JSONB,
    ADD COLUMN idempotency_key VARCHAR(255),
    ADD COLUMN locked_until TIMESTAMPTZ,
    ADD COLUMN first_attempt_at TIMESTAMPTZ;

-- Validate email payload
ALTER TABLE notifications
    ADD CONSTRAINT notifications_email_payload_check
    CHECK (
        email_payload IS NULL
        OR jsonb_typeof(email_payload) = 'object'
    );

-- Prevent duplicate notification keys
ALTER TABLE notifications
    ADD CONSTRAINT notifications_idempotency_key_unique
    UNIQUE (idempotency_key);
    