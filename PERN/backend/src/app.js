const express = require('express');
const config = require('./config/env');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const { apiLimiter } = require('./middleware/rateLimiter');

const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const auditLogRoutes = require('./routes/auditLogs');
const passwordResetRoutes = require('./routes/passwordReset');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan(config.isProduction ? 'combined' : 'dev'));
app.use(requestLogger);
app.use(apiLimiter);

app.get('/api/health', (req, res) => {
    res.status(200).json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(), 
        environment: config.env
    });
});

app.use('/api', passwordResetRoutes);
app.use('/api', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/audit-logs', auditLogRoutes);

app.use((req, res) => {
    res.status(404).json({
        status: false,
        message: 'Route not found',
        path: req.path,
        method: req.method
    });
});

app.use(errorHandler);

module.exports = app;