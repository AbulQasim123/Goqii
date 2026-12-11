const { Op, fn, col } = require('sequelize');
const { AuditLog, User } = require('../models');

const create = (data) => AuditLog.create(data);

const search = ({ action, search, fromDate, toDate, limit, offset }) => {
    const where = {};
    if (action) where.action = action;
    if (search) where.description = { [Op.iLike]: `%${search}%` };
    if (fromDate || toDate) {
        where.created_at = {};
        if (fromDate) where.created_at[Op.gte] = fromDate;
        if (toDate) where.created_at[Op.lte] = toDate;
    }

    return AuditLog.findAndCountAll({
        where,
        include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }],
        order: [['created_at', 'DESC']],
        limit,
        offset,
    });
};

const findDistinctActions = () =>
    AuditLog.findAll({
        attributes: [[fn('DISTINCT', col('action')), 'action']],
        order: [['action', 'ASC']],
        raw: true,
    });

module.exports = { create, search, findDistinctActions };