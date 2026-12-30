-- ========================================
-- Seed 001
-- Nishant Enterprises Initial Business Data
-- ========================================

INSERT INTO services (
    name,
    slug,
    description,
    is_active
)
VALUES
(
    'Gate & Grill Works',
    'gate-grill',
    'Custom gates, grills, railings, shutters and fabrication work.',
    TRUE
),
(
    'Tent House & Decoration',
    'tent-decoration',
    'Tent house, event decoration and related services.',
    TRUE
),
(
    'Tractor & Agriculture',
    'tractor-agri',
    'Digging, sowing, ploughing, harvesting and trolley services.',
    TRUE
),
(
    'Construction & Centering',
    'construction-centering',
    'Roof slab, beam and column centering services.',
    TRUE
),
(
    'Diesel Pump Service',
    'diesel-pump',
    'Diesel pump repair, servicing, installation and spare parts.',
    TRUE
)
ON CONFLICT (slug) DO NOTHING;


INSERT INTO business_settings (
    id,
    business_name,
    tagline,
    email,
    address,
    website_url
)
VALUES (
    1,
    'Nishant Enterprises',
    'Your Work, Our Commitment',
    'nishantenterprise.in@gmail.com',
    'Chhechhauri, Pandwa, Palamu, Jharkhand, India',
    'https://nishantenterprise.in'
)
ON CONFLICT (id) DO NOTHING;