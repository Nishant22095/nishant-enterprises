// Parse and validate pagination and search parameters
function parseListQuery(query = {}) {
    const {
        page = '1',
        limit = '20',
        search = ''
    } = query;

    if (
        typeof page !== 'string' ||
        !/^[1-9]\d*$/.test(page) ||
        typeof limit !== 'string' ||
        !/^[1-9]\d*$/.test(limit)
    ) {
        return { error: 'Invalid pagination parameters' };
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
        !Number.isSafeInteger(pageNumber) ||
        pageNumber > 100000 ||
        !Number.isSafeInteger(limitNumber) ||
        limitNumber > 100
    ) {
        return { error: 'Pagination limit exceeded' };
    }

    if (
        typeof search !== 'string' ||
        search.trim().length > 150
    ) {
        return { error: 'Invalid search parameter' };
    }

    return {
        page: pageNumber,
        limit: limitNumber,
        offset: (pageNumber - 1) * limitNumber,
        search: search.trim()
    };
}

// Create pagination response metadata
function buildPagination(total, page, limit) {
    const totalRecords = Number(total);
    const totalPages = Math.ceil(totalRecords / limit);

    return {
        page,
        limit,
        total_records: totalRecords,
        total_pages: totalPages,
        has_next_page: page < totalPages,
        has_previous_page: page > 1
    };
}

module.exports = {
    parseListQuery,
    buildPagination
};