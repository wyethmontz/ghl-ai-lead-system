import { Router, type Request, type Response } from 'express';
import { validateWebhookSignature, webhookAck, parseGHLWebhook } from '../../ghl/webhook';
import { handleNewLead } from '../../workflows/lead-intake';
import { handleInboundSMS } from '../../workflows/conversation';
import { confirmBooking } from '../../workflows/booking';
import { getLeadByGhlId, getLeadByPhone } from '../../db/leads';
import { logger } from '../../utils/logger';

const router = Router();

// POST /webhook/ghl — new lead from GHL form submission
router.post('/webhook/ghl', (req: Request, res: Response) => {
  if (!validateWebhookSignature(req)) {
    res.status(401).json({ error: 'Invalid webhook signature' });
    return;
  }

  webhookAck(res); // Respond immediately before async processing

  const body = req.body as Record<string, unknown>;
  logger.info('GHL webhook received', { type: body['type'] });

  setImmediate(async () => {
    try {
      const payload = parseGHLWebhook(body);

      if (payload.type === 'ContactCreate' || payload.type === 'FormSubmission') {
        const contact = payload.contact;
        if (!contact) return;

        const nameParts = (contact.name ?? '').split(' ');
        await handleNewLead({
          ghlContactId: contact.id,
          firstName: contact.firstName ?? nameParts[0] ?? 'Friend',
          lastName: contact.lastName ?? nameParts.slice(1).join(' '),
          phone: contact.phone ?? '',
          email: contact.email ?? undefined,
        });
      }
    } catch (err) {
      logger.error('Error processing GHL webhook', { error: String(err) });
    }
  });
});

// POST /webhook/sms-reply — inbound SMS from GHL
router.post('/webhook/sms-reply', (req: Request, res: Response) => {
  if (!validateWebhookSignature(req)) {
    res.status(401).json({ error: 'Invalid webhook signature' });
    return;
  }

  webhookAck(res);

  const body = req.body as Record<string, unknown>;
  logger.info('SMS reply webhook received');

  setImmediate(async () => {
    try {
      const contactId = (body['contactId'] ?? body['contact_id']) as string | undefined;
      const phone = (body['from'] ?? body['phone']) as string | undefined;
      const message = (body['body'] ?? body['message']) as string | undefined;

      if (!message) {
        logger.warn('SMS webhook missing message body');
        return;
      }

      // Check if this is a booking slot selection reply (1, 2, or 3)
      const trimmed = message.trim();
      if (['1', '2', '3'].includes(trimmed)) {
        const lead = contactId ? getLeadByGhlId(contactId) : phone ? getLeadByPhone(phone) : undefined;
        if (lead && lead.status === 'hot') {
          await confirmBooking(lead.id, parseInt(trimmed, 10) - 1);
          return;
        }
      }

      await handleInboundSMS({ contactId, phone, message });
    } catch (err) {
      logger.error('Error processing SMS reply webhook', { error: String(err) });
    }
  });
});

export { router as webhooksRouter };
