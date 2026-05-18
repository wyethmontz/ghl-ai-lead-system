import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from '../config';
import { webhooksRouter } from './routes/webhooks';
import { healthRouter } from './routes/health';
import { apiRouter } from './routes/api';
import { logger } from '../utils/logger';

export function createApp(): express.Express {
  const app = express();

  app.use(helmet());
  app.use(cors({
    origin: config.server.nodeEnv === 'production' ? false : '*',
    methods: ['GET', 'POST'],
  }));
  app.use(express.json({ limit: '1mb' }));

  // Request logging
  app.use((req, _res, next) => {
    logger.debug(`${req.method} ${req.path}`);
    next();
  });

  app.use(webhooksRouter);
  app.use(healthRouter);
  app.use(apiRouter);

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Error handler
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error('Unhandled error', { message: err.message, stack: err.stack });
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
