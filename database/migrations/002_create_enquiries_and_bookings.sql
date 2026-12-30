-- ========================================
-- Migration 002
-- Create Enquiries and Bookings Tables
-- ========================================

CREATE TABLE enquiries (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    customer_id BIGINT NOT NULL
        REFERENCES customers(id) ON DELETE RESTRICT,

    service_id BIGINT NOT NULL
        REFERENCES services(id) ON DELETE RESTRICT,

    message TEXT NOT NULL,
    service_location TEXT,
    preferred_date DATE,
    admin_notes TEXT,

    status VARCHAR(20) NOT NULL DEFAULT 'new'
        CHECK (status IN (
            'new',
            'contacted',
            'confirmed',
            'completed',
            'cancelled'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, customer_id, service_id)
);


CREATE TABLE bookings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    enquiry_id BIGINT UNIQUE,

    customer_id BIGINT NOT NULL
        REFERENCES customers(id) ON DELETE RESTRICT,

    service_id BIGINT NOT NULL
        REFERENCES services(id) ON DELETE RESTRICT,

    booking_date DATE,
    service_location TEXT,
    requirement TEXT,
    admin_notes TEXT,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'confirmed',
            'in_progress',
            'completed',
            'cancelled'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (enquiry_id, customer_id, service_id)
        REFERENCES enquiries(id, customer_id, service_id)
        ON DELETE RESTRICT
);