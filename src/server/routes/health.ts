import { Router } from 'express';
import { getDb } from '../../db/schema';
import { getDailyStats } from '../../db/leads';

const router = Router();

router.get('/health', (_req, res) => {
  try {
    // Quick DB connectivity check
    getDb().prepare('SELECT 1').get();
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }
});

router.get('/api/daily-stats', (_req, res) => {
  const stats = getDailyStats();
  res.json({
    ...stats,
    date: new Date().toISOString().split('T')[0],
  });
});

router.get('/api/leads', (_req, res) => {
  const { getAllLeads } = require('../../db/leads');
  res.json(getAllLeads());
});

router.get('/api/leads/:id/conversation', (req, res) => {
  const { getConversation } = require('../../db/conversations');
  const id = parseInt(req.params['id'] ?? '0', 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid lead ID' });
    return;
  }
  res.json(getConversation(id));
});

export { router as healthRouter };
