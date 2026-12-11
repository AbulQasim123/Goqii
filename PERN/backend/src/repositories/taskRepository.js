const { fn, col } = require('sequelize');
const { Task, User } = require('../models');

const USER_ATTRIBUTES = ['id', 'name', 'email', 'role'];
const withUser = [{ model: User, as: 'user', attributes: USER_ATTRIBUTES }];

// userId undefined => saare tasks (admin)
const findAndCount = ({ userId, status, limit, offset }) => {
    const where = {};
    if (userId) where.user_id = userId;
    if (status) where.status = status;

    return Task.findAndCountAll({
        where,
        include: withUser,
        order: [['due_date', 'ASC NULLS LAST'], ['created_at', 'DESC']],
        limit,
        offset,
    });
};

const findById = (id, { includeUser = false } = {}) =>
    Task.findByPk(id, includeUser ? { include: withUser } : undefined);

const create = async (data) => {
    const task = await Task.create(data);
    return task.reload({ include: withUser });
};

const update = async (task, changes) => {
    await task.update(changes);
    return task.reload({ include: withUser });
};

const remove = (task) => task.destroy();

const countByStatus = (userId) =>
    Task.findAll({
        where: userId ? { user_id: userId } : {},
        attributes: ['status', [fn('COUNT', '*'), 'count']],
        group: ['status'],
        order: [['status', 'ASC']],
        raw: true,
    });

const countPerUser = () =>
    User.findAll({
        attributes: ['name', [fn('COUNT', col('tasks.id')), 'task_count']],
        include: [{ model: Task, as: 'tasks', attributes: [] }],
        group: ['User.id', 'User.name'],
        order: [['name', 'ASC']],
        raw: true,
    });

module.exports = { findAndCount, findById, create, update, remove, countByStatus, countPerUser };