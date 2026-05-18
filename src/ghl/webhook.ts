import type { Request, Response } from 'express';
import crypto from 'crypto';
import { config } from '../config';
import type { GHLWebhookPayload } from './types';

export function validateWebhookSignature(req: Request): boolean {
  const signature = req.headers['x-ghl-signature'] as string | undefined;

  if (config.server.nodeEnv === 'development') {
    return true;
  }

  if (!signature) return false;

  const hmac = crypto.createHmac('sha256', config.server.webhookSecret);
  const digest = hmac.update(JSON.stringify(req.body)).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
}

export function parseGHLWebhook(body: unknown): GHLWebhookPayload {
  const payload = body as Record<string, unknown>;

  if (typeof payload !== 'object' || !payload) {
    throw new Error('Invalid webhook payload: not an object');
  }

  if (typeof payload['type'] !== 'string') {
    throw new Error('Invalid webhook payload: missing type field');
  }

  return payload as unknown as GHLWebhookPayload;
}

export function webhookAck(res: Response): void {
  // Always return 200 immediately — processing happens async
  res.status(200).json({ received: true });
}
