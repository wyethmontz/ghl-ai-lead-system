import axios from 'axios';
import { config } from '../config';
import { logger } from '../utils/logger';

export async function sendSlackMessage(text: string, blocks?: unknown[]): Promise<void> {
  if (!config.slack.webhookUrl || config.slack.webhookUrl === 'your-slack-webhook-url') {
    logger.debug('Slack webhook not configured, skipping notification');
    return;
  }

  try {
    await axios.post(config.slack.webhookUrl, {
      text,
      ...(blocks ? { blocks } : {}),
    });
  } catch (err) {
    // Never let a Slack notification failure crash the main workflow
    logger.error('Failed to send Slack notification', { error: String(err) });
  }
}
