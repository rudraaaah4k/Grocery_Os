import app from './app';
import { PORT, NODE_ENV } from './config/env';
import logger from './config/logger';

app.listen(PORT, () => {
  logger.info(`🛒 GroceryOS API running on port ${PORT}`, { env: NODE_ENV });
  logger.info(`   Health: http://localhost:${PORT}/health`);
  logger.info(`   API:    http://localhost:${PORT}/api`);
});
