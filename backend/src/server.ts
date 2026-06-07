import app from './app';
import { config } from './config';
import logger from './utils/logger';

const server = app.listen(config.port, () => {
  logger.info(`==================================================`);
  logger.info(`  DecodeLabs Backend API (Project 2) is running! `);
  logger.info(`  Environment: ${config.nodeEnv}                 `);
  logger.info(`  Port:        ${config.port}                    `);
  logger.info(`  Interactive Playground: http://localhost:${config.port}`);
  logger.info(`==================================================`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received. Closing HTTP server gracefully...');
  server.close(() => {
    logger.info('HTTP server closed.');
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received. Closing HTTP server gracefully...');
  server.close(() => {
    logger.info('HTTP server closed.');
  });
});
