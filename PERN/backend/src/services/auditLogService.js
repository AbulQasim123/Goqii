const auditLogRepository = require('../repositories/auditLogRepository');

const list = async ({ action, search, fromDate, toDate, page, perPage }) => {
    const { count, rows } = await auditLogRepository.search({
        action,
        search,
        fromDate,
        toDate,
        limit: perPage,
        offset: (page - 1) * perPage,
    });
    return { rows, count };
};

const getActions = async () => {
    const rows = await auditLogRepository.findDistinctActions();
    return rows.map((r) => r.action);
};

module.exports = { list, getActions };