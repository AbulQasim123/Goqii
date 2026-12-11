const { PasswordReset } = require('../models');

const findByEmail = (email) => PasswordReset.findOne({ where: { email } });

const create = ({ email, token }) =>
    PasswordReset.create({ email, token, created_at: new Date() });

const deleteByEmail = (email) => PasswordReset.destroy({ where: { email } });

module.exports = { findByEmail, create, deleteByEmail };