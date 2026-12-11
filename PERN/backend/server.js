const config = require('./src/config/env'); // sabse pehle: .env load + validate
const app = require('./src/app');
const { sequelize } = require('./src/models');

const start = async () => {
    try {
        // Test DB connection
        await sequelize.authenticate();
        console.log('PostgreSQL connected via Sequelize');

        app.listen(config.port, () => {
            console.log(`Server running at http://localhost:${config.port} (${config.env})`);
        });
    } catch (err) {
        console.error('Failed to start server:', err.message);
        process.exit(1);
    }
};

start();