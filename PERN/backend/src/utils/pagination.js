const MAX_PER_PAGE = 100;

// ?page=2&per_page=10 -> { page, perPage }
const getPagination = (query, defaultPerPage = 10) => {
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const perPage = Math.min(Math.max(parseInt(query.per_page, 10) || defaultPerPage, 1), MAX_PER_PAGE);
    return { page, perPage };
};

module.exports = { getPagination };