import { Router } from 'express';
import { getAllLeads, getDailyStats } from '../../db/leads';
import { getDb } from '../../db/schema';

export const apiRouter = Router();

apiRouter.get('/api/leads', (_req, res) => {
  const leads = getAllLeads();
  res.json(leads);
});

apiRouter.get('/api/daily-stats', (_req, res) => {
  const stats = getDailyStats();
  res.json({
    ...stats,
    date: new Date().toISOString().split('T')[0],
  });
});

apiRouter.get('/api/leads/:id/conversation', (req, res) => {
  const id = parseInt(req.params.id ?? '', 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid lead id' });
    return;
  }
  const messages = getDb()
    .prepare('SELECT * FROM conversations WHERE lead_id = ? ORDER BY timestamp ASC')
    .all(id);
  res.json(messages);
});
