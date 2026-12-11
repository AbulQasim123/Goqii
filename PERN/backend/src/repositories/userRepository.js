const { User } = require('../models');

const findById = (id, attributes) =>
    User.findByPk(id, attributes ? { attributes } : undefined);

const findByEmail = (email) => User.findOne({ where: { email } });

const create = (data) => User.create(data);

// Password hashing beforeSave hook model mein hai, yahan sirf save hota hai
const save = (user) => user.save();

module.exports = { findById, findByEmail, create, save };