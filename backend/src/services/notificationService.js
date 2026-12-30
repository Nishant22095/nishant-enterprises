const { Resend } = require('resend');
const pool = require('../config/db');

const {
    enquiryEmailTemplate,
    bookingEmailTemplate,
    reviewEmailTemplate
} = require('../utils/emailTemplates');

// Retry configuration
const MAX_ATTEMPTS = 3;
const RETRY_INTERVAL = 60 * 1000;

let isProcessing = false;
let retryTimer = null;

// Notification configuration
const notificationTypes = {
    enquiry: {
        eventType: 'new_enquiry',
        template: enquiryEmailTemplate
    },

    booking: {
        eventType: 'new_booking',
        template: bookingEmailTemplate
    },

    review: {
        eventType: 'new_review',
        template: reviewEmailTemplate
    }
};

// Create a durable notification record
async function queueNotification(type, data, db = pool) {
    if (!Object.hasOwn(notificationTypes, type)) {
        throw new Error('Invalid notification type');
    }

    if (!data?.id) {
        throw new Error('Missing notification record ID');
    }

    const config = notificationTypes[type];
    const email = config.template(data);

    const payload = {
        from: process.env.EMAIL_FROM,
        to: [process.env.NOTIFICATION_EMAIL],
        subject: email.subject,
        html: email.html
    };

    const idempotencyKey =
        `nishant-enterprises/${config.eventType}/${data.id}`;

    const result = await db.query(
        `INSERT INTO notifications (
            enquiry_id,
            booking_id,
            review_id,
            event_type,
            channel,
            status,
            email_payload,
            idempotency_key,
            next_retry_at
        )
        VALUES (
            $1, $2, $3, $4,
            'email', 'pending',
            $5::jsonb, $6, NOW()
        )
        ON CONFLICT (idempotency_key) DO NOTHING
        RETURNING id`,
        [
            type === 'enquiry' ? data.id : null,
            type === 'booking' ? data.id : null,
            type === 'review' ? data.id : null,
            config.eventType,
            JSON.stringify(payload),
            idempotencyKey
        ]
    );

    return result.rows[0]?.id || null;
}

// Process an individual notification
async function processNotification(notificationId) {
    // Atomically claim notification
    const result = await pool.query(
        `UPDATE notifications
         SET locked_until = NOW() + INTERVAL '5 minutes',
             attempt_count = attempt_count + 1,
             first_attempt_at = COALESCE(
                 first_attempt_at, NOW()
             )
         WHERE id = $1
           AND status IN ('pending', 'failed')
           AND attempt_count < $2
           AND email_payload IS NOT NULL
           AND idempotency_key IS NOT NULL
           AND next_retry_at <= NOW()
           AND (
               locked_until IS NULL
               OR locked_until <= NOW()
           )
           AND (
               first_attempt_at IS NULL
               OR first_attempt_at >
                   NOW() - INTERVAL '23 hours'
           )
         RETURNING *`,
        [notificationId, MAX_ATTEMPTS]
    );

    if (result.rows.length === 0) {
        return { success: false, skipped: true };
    }

    const notification = result.rows[0];

    try {
        if (
            !process.env.RESEND_API_KEY ||
            !notification.email_payload.from ||
            !notification.email_payload.to?.[0]
        ) {
            throw new Error(
                'Email configuration is missing'
            );
        }

        const resend = new Resend(
            process.env.RESEND_API_KEY
        );

        const { data, error } =
            await resend.emails.send(
                notification.email_payload,
                {
                    idempotencyKey:
                        notification.idempotency_key
                }
            );

        if (error || !data?.id) {
            throw new Error(
                error?.name || 'Email sending failed'
            );
        }

    } catch (error) {
        const retryDelay =
            notification.attempt_count === 1 ? 5 : 15;

        await pool.query(
            `UPDATE notifications
             SET status = 'failed',
                 last_error = $1,
                 locked_until = NULL,
                 next_retry_at = CASE
                     WHEN attempt_count < $2
                     THEN NOW() +
                         ($3::integer * INTERVAL '1 minute')
                     ELSE NULL
                 END
             WHERE id = $4
               AND attempt_count = $5`,
            [
                error.message.slice(0, 500),
                MAX_ATTEMPTS,
                retryDelay,
                notification.id,
                notification.attempt_count
            ]
        );

        console.error(
            `Notification #${notification.id} failed:`,
            error.message
        );

        return {
            success: false,
            notificationId: notification.id
        };
    }

    // Record successful email submission
    try {
        await pool.query(
            `UPDATE notifications
             SET status = 'sent',
                 sent_at = NOW(),
                 last_error = NULL,
                 next_retry_at = NULL,
                 locked_until = NULL
             WHERE id = $1
               AND attempt_count = $2`,
            [
                notification.id,
                notification.attempt_count
            ]
        );

        console.log(
            `Notification #${notification.id} sent`
        );

        return {
            success: true,
            notificationId: notification.id
        };

    } catch (error) {
        console.error(
            'Email accepted but status update failed:',
            notification.id,
            error.code
        );

        return {
            success: true,
            statusSaved: false,
            notificationId: notification.id
        };
    }
}

// Maintain compatibility with existing controllers
async function sendNotification(type, data) {
    const notificationId =
        await queueNotification(type, data);

    if (!notificationId) {
        return { success: false, skipped: true };
    }

    return processNotification(notificationId);
}

// Process pending and failed notifications
async function processPendingNotifications() {
    if (isProcessing) return;

    isProcessing = true;

    try {
        // Stop expired or exhausted notifications
        await pool.query(
            `UPDATE notifications
             SET status = 'failed',
                 next_retry_at = NULL,
                 locked_until = NULL,
                 last_error = COALESCE(
                     last_error,
                     'Retry limit or safe retry window exceeded'
                 )
             WHERE status IN ('pending', 'failed')
               AND next_retry_at IS NOT NULL
               AND (
                   locked_until IS NULL
                   OR locked_until <= NOW()
               )
               AND (
                   attempt_count >= $1
                   OR first_attempt_at <=
                       NOW() - INTERVAL '23 hours'
               )`,
            [MAX_ATTEMPTS]
        );

        const result = await pool.query(
            `SELECT id
             FROM notifications
             WHERE status IN ('pending', 'failed')
               AND attempt_count < $1
               AND email_payload IS NOT NULL
               AND next_retry_at <= NOW()
               AND (
                   locked_until IS NULL
                   OR locked_until <= NOW()
               )
             ORDER BY next_retry_at ASC, id ASC
             LIMIT 10`,
            [MAX_ATTEMPTS]
        );

        for (const notification of result.rows) {
            try {
                await processNotification(notification.id);

            } catch (error) {
                console.error(
                    'Notification processing error:',
                    notification.id,
                    error.message
                );
            }
        }

    } catch (error) {
        console.error(
            'Notification worker error:',
            error.message
        );

    } finally {
        isProcessing = false;
    }
}

// Start automatic retry worker
function startNotificationWorker() {
    if (retryTimer) return;

    void processPendingNotifications();

    retryTimer = setInterval(
        processPendingNotifications,
        RETRY_INTERVAL
    );

    retryTimer.unref();

    console.log('Notification retry worker started');
}

// Stop automatic retry worker
function stopNotificationWorker() {
    if (retryTimer) {
        clearInterval(retryTimer);
        retryTimer = null;
    }
}

module.exports = {
    sendNotification,
    queueNotification,
    processNotification,
    processPendingNotifications,
    startNotificationWorker,
    stopNotificationWorker
};