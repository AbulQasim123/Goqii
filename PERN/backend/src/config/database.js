const config = require('./env');

const common = {
    username: config.db.user,
    password: config.db.password,
    database: config.db.name,
    host: config.db.host,
    port: config.db.port,
    dialect: 'postgres',
    logging: false,
    pool: {
        max: 20,
        min: 2,
        acquire: 30000,
        idle: 10000,
    },
    define: {
        timestamps: true,
        underscored: true,          // created_at instead of createdAt
        freezeTableName: true,      // Don't pluralize
    },
};

module.exports = {
    development: common,
    test: common,
    production: {
        ...common,
        dialectOptions: {
            ssl: config.db.ssl ? { require: true, rejectUnauthorized: false } : false,
        },
    },
};