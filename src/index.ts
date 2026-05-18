import 'dotenv/config';
import { config } from './config';
import { initDb } from './db/schema';
import { createApp } from './server/app';
import { logger } from './utils/logger';

async function main(): Promise<void> {
  logger.info(`Starting ${config.business.name} AI Lead System`, {
    env: config.server.nodeEnv,
    niche: config.business.niche,
  });

  // Initialize SQLite — creates tables if they don't exist
  initDb();
  logger.info('Database initialized', { path: config.db.path });

  const app = createApp();

  app.listen(config.server.port, () => {
    logger.info(`Server running on port ${config.server.port}`, {
      webhookGHL: `POST http://localhost:${config.server.port}/webhook/ghl`,
      webhookSMS: `POST http://localhost:${config.server.port}/webhook/sms-reply`,
      health: `GET  http://localhost:${config.server.port}/health`,
    });
  });
}

main().catch((err: unknown) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
