const taskService = require('../services/taskService');
const { paginated } = require('../utils/responseHelper');
const { getPagination } = require('../utils/pagination');
const asyncHandler = require('../utils/asyncHandler');

const index = asyncHandler(async (req, res) => {
    const { page, perPage } = getPagination(req.query, 10);
    const { rows, count } = await taskService.list(req.user, {
        page,
        perPage,
        status: req.query.status,
    });
    return paginated(res, rows, page, perPage, count);
});

const store = asyncHandler(async (req, res) => {
    const task = await taskService.create(req.user, req.body, req.ip);
    res.status(201).json(task);
});

const show = asyncHandler(async (req, res) => {
    const task = await taskService.getById(req.user, req.params.id);
    res.json({ data: task });
});

const update = asyncHandler(async (req, res) => {
    const task = await taskService.update(req.user, req.params.id, req.body, req.ip);
    res.json(task);
});

const destroy = asyncHandler(async (req, res) => {
    await taskService.remove(req.user, req.params.id, req.ip);
    res.json({ message: 'Task deleted successfully' });
});

const stats = asyncHandler(async (req, res) => {
    const data = await taskService.getStats(req.user);
    res.json({ data });
});

module.exports = { index, store, show, update, destroy, stats };