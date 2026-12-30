const fs = require('node:fs');
const path = require('node:path');

const pool = require('../../backend/src/config/db');
const cloudinary = require('../../backend/src/config/cloudinary');

const imagesDirectory = path.resolve(__dirname, '../../images');

const execute = process.argv.includes('--execute');

const galleryConfig = [
    {
        folder: 'gate-grill',
        prefix: 'gate',
        slug: 'gate-grill',
        count: 12
    },
    {
        folder: 'tent-decoration',
        prefix: 'tent',
        slug: 'tent-decoration',
        count: 18
    },
    {
        folder: 'tractor-agri',
        prefix: 'tractor',
        slug: 'tractor-agri',
        count: 18
    },
    {
        folder: 'centering',
        prefix: 'centring',
        slug: 'construction-centering',
        count: 12
    },
    {
        folder: 'diesel-pump',
        prefix: 'pump',
        slug: 'diesel-pump',
        count: 12
    }
];

async function migrateGallery() {
    let inserted = 0;
    let skipped = 0;

    try {
        console.log('Gallery migration started');

        console.log(
            execute ? 'Mode: EXECUTE' : 'Mode: DRY RUN'
        );

        const serviceResult = await pool.query(`
            SELECT id, name, slug
            FROM services
            WHERE is_active = TRUE
        `);

        const services = new Map(
            serviceResult.rows.map(service => [
                service.slug,
                service
            ])
        );

        const photos = [];

        // Verify all services and files before uploading

        for (const config of galleryConfig) {
            const service = services.get(config.slug);

            if (!service) {
                throw new Error(
                    `Service not found: ${config.slug}`
                );
            }

            for (let i = 1; i <= config.count; i++) {
                const number = String(i).padStart(2, '0');

                const fileName =
                    `${config.prefix}-${number}.webp`;

                const filePath = path.join(
                    imagesDirectory,
                    config.folder,
                    fileName
                );

                if (!fs.existsSync(filePath)) {
                    throw new Error(
                        `Missing image: ${fileName}`
                    );
                }

                const publicId =
                    `nishant-enterprises/gallery/${config.folder}/${config.prefix}-${number}`;

                photos.push({
                    serviceId: service.id,
                    fileName,
                    filePath,
                    publicId,
                    sortOrder: i,
                    title: `${service.name} ${number}`,
                    altText: `${service.name} - Nishant Enterprises, Palamu - ${number}`
                });
            }

            console.log(
                `Verified: ${config.folder} (${config.count} photos)`
            );
        }

        console.log(`Total photos verified: ${photos.length}`);

        if (photos.length !== 72) {
            throw new Error('Expected exactly 72 photos');
        }

        // Stop here during dry run

        if (!execute) {
            console.log('Dry run completed successfully');
            console.log('No images uploaded');
            console.log('No database changes made');
            return;
        }

        // Upload images and save database records

        for (const photo of photos) {
            const existing = await pool.query(
                `SELECT id FROM gallery
                 WHERE public_id = $1`,
                [photo.publicId]
            );

            if (existing.rowCount > 0) {
                console.log(`Skipped: ${photo.fileName}`);
                skipped++;
                continue;
            }

            const uploaded = await cloudinary.uploader.upload(
                photo.filePath,
                {
                    public_id: photo.publicId,
                    resource_type: 'image',
                    overwrite: false,
                    unique_filename: false
                }
            );

            if (
                !uploaded.secure_url ||
                uploaded.public_id !== photo.publicId
            ) {
                throw new Error(
                    `Unexpected upload result: ${photo.fileName}`
                );
            }

            const result = await pool.query(
                `INSERT INTO gallery (
                    service_id,
                    title,
                    alt_text,
                    image_url,
                    public_id,
                    storage_provider,
                    sort_order,
                    is_active,
                    is_featured
                )
                VALUES (
                    $1, $2, $3, $4, $5,
                    'cloudinary', $6, TRUE, FALSE
                )
                ON CONFLICT (public_id) DO NOTHING`,
                [
                    photo.serviceId,
                    photo.title,
                    photo.altText,
                    uploaded.secure_url,
                    uploaded.public_id,
                    photo.sortOrder
                ]
            );

            if (result.rowCount === 1) {
                inserted++;
                console.log(`Migrated: ${photo.fileName}`);
            } else {
                skipped++;
            }
        }

        console.log('\nGallery migration completed');
        console.log(`Inserted: ${inserted}`);
        console.log(`Skipped: ${skipped}`);
        console.log(`Total: ${inserted + skipped}`);

    } catch (error) {
        console.error('Migration failed:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

migrateGallery();