// Escape CSV values and prevent spreadsheet formula injection
function escapeCsvValue(value) {
    if (value === null || value === undefined) {
        return '""';
    }

    let text = value instanceof Date
        ? value.toISOString()
        : String(value);

    // Prevent CSV formula injection
    if (/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text)) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

// Convert database records into CSV
function generateCsv(columns, rows) {
    const header = columns
        .map(column => escapeCsvValue(column.label))
        .join(',');

    const records = rows.map(row =>
        columns
            .map(column => escapeCsvValue(row[column.key]))
            .join(',')
    );

    // UTF-8 BOM for Excel compatibility
    return '\uFEFF' + [header, ...records].join('\r\n');
}

// Send CSV download response
function sendCsv(res, filename, columns, rows) {
    const csv = generateCsv(columns, rows);

    res.setHeader(
        'Content-Type',
        'text/csv; charset=utf-8'
    );

    res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filename}"`
    );

    res.setHeader('Cache-Control', 'no-store');

    return res.status(200).send(csv);
}

module.exports = {
    generateCsv,
    sendCsv
};