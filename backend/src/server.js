const app  = require('./app');
const db   = require('./models');
const ensureDatabaseExists = require('./config/initDb');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 3000;

/**
 * Main application startup
 */
const startServer = async () => {
  try {
    // 1. Ensure the database itself exists
    await ensureDatabaseExists();

    // 2. Synchronize models (Create/Alter Tables)
    await db.sequelize.sync();
    logger.info('Database synchronized successfully.');

    // 3. Start listening
    app.listen(PORT, () => {
      logger.info(`EMS Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Closing server...');
  process.exit(0);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});
