const auditLogService = require('../services/auditLogService');
const { getPagination } = require('../utils/pagination');
const asyncHandler = require('../utils/asyncHandler');

const index = asyncHandler(async (req, res) => {
    const { page, perPage } = getPagination(req.query, 15);
    const { action, search, from_date, to_date } = req.query;

    const { rows, count } = await auditLogService.list({
        action,
        search,
        fromDate: from_date,
        toDate: to_date,
        page,
        perPage,
    });

    res.json({
        data: {
            current_page: page,
            data: rows,
            per_page: perPage,
            total: count,
            last_page: Math.ceil(count / perPage) || 1,
        },
    });
});

const actions = asyncHandler(async (req, res) => {
    const data = await auditLogService.getActions();
    res.json({ data });
});

module.exports = { index, actions };