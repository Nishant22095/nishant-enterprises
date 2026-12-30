// Escape user input to prevent HTML injection
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Format date and time in Indian timezone
function formatDate(value) {
    if (!value) return 'Not specified';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return 'Not specified';
    }

    return date.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short'
    });
}

// Format booking date
function formatBookingDate(value) {
    if (!value) return 'Not specified';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return 'Not specified';
    }

    return date.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium'
    });
}

// Common email layout
function createEmailTemplate(title, rows) {
    const tableRows = rows.map(([label, value]) => `
        <tr>
            <td style="
                padding:12px;
                border-bottom:1px solid #e2e8f0;
                color:#475569;
                font-weight:600;
                width:35%;
                vertical-align:top;
            ">
                ${escapeHtml(label)}
            </td>

            <td style="
                padding:12px;
                border-bottom:1px solid #e2e8f0;
                color:#0f172a;
                overflow-wrap:anywhere;
                white-space:pre-wrap;
            ">${escapeHtml(value || 'Not specified')}</td>
        </tr>
    `).join('');

    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1.0">
        <title>${escapeHtml(title)}</title>
    </head>

    <body style="
        margin:0;
        padding:20px 10px;
        background-color:#f1f5f9;
        font-family:Arial, sans-serif;
    ">

        <div style="
            max-width:600px;
            margin:0 auto;
            background-color:#ffffff;
            border-radius:12px;
            overflow:hidden;
            border:1px solid #e2e8f0;
        ">

            <!-- Header -->

            <div style="
                background-color:#0f172a;
                padding:25px 20px;
                text-align:center;
            ">

                <h1 style="
                    margin:0;
                    color:#ffffff;
                    font-size:24px;
                ">
                    Nishant Enterprises
                </h1>

                <p style="
                    margin:8px 0 0;
                    color:#cbd5e1;
                    font-size:14px;
                ">
                    Your Work, Our Commitment
                </p>

            </div>

            <!-- Content -->

            <div style="padding:24px 18px;">

                <h2 style="
                    margin:0 0 20px;
                    font-size:20px;
                    color:#1d4ed8;
                ">
                    ${escapeHtml(title)}
                </h2>

                <table
                    width="100%"
                    cellpadding="0"
                    cellspacing="0"
                    style="
                        border-collapse:collapse;
                        table-layout:fixed;
                        font-size:14px;
                        line-height:1.6;
                    "
                >
                    ${tableRows}
                </table>

            </div>

            <!-- Footer -->

            <div style="
                background-color:#f8fafc;
                padding:18px;
                text-align:center;
                border-top:1px solid #e2e8f0;
            ">

                <p style="
                    margin:0;
                    font-size:12px;
                    color:#64748b;
                ">
                    Automated business notification
                </p>

                <p style="margin:8px 0 0;">
                    <a href="https://nishantenterprise.in"
                       style="
                           color:#2563eb;
                           text-decoration:none;
                           font-size:13px;
                       ">
                        nishantenterprise.in
                    </a>
                </p>

            </div>

        </div>

    </body>
    </html>
    `;
}

// New enquiry notification
function enquiryEmailTemplate(data) {
    return {
        subject: 'New Enquiry - Nishant Enterprises',

        html: createEmailTemplate(
            'New Customer Enquiry',
            [
                ['Enquiry ID', data.id],
                ['Customer Name', data.full_name],
                ['Mobile Number', data.phone],
                ['Service', data.service_name],
                ['Location', data.service_location],
                ['Preferred Date',
                    formatBookingDate(data.preferred_date)],
                ['Message', data.message],
                ['Received At', formatDate(data.created_at)]
            ]
        )
    };
}

// New booking notification
function bookingEmailTemplate(data) {
    return {
        subject: 'New Booking Request - Nishant Enterprises',

        html: createEmailTemplate(
            'New Booking Request',
            [
                ['Booking ID', data.id],
                ['Customer Name', data.full_name],
                ['Mobile Number', data.phone],
                ['Service', data.service_name],
                ['Location', data.service_location],
                ['Booking Date',
                    formatBookingDate(data.booking_date)],
                ['Requirement', data.requirement],
                ['Received At', formatDate(data.created_at)]
            ]
        )
    };
}

// New review notification
function reviewEmailTemplate(data) {
    return {
        subject: 'New Review - Nishant Enterprises',

        html: createEmailTemplate(
            'New Review Awaiting Approval',
            [
                ['Review ID', data.id],
                ['Reviewer Name', data.reviewer_name],
                ['Service', data.service_name],
                ['Rating', `${data.rating} / 5`],
                ['Comment', data.comment],
                ['Status', 'Pending Approval'],
                ['Received At', formatDate(data.created_at)]
            ]
        )
    };
}

module.exports = {
    enquiryEmailTemplate,
    bookingEmailTemplate,
    reviewEmailTemplate
};