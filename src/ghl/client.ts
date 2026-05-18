import axios, { type AxiosInstance, type AxiosError } from 'axios';
import { config } from '../config';
import { logger } from '../utils/logger';
import type {
  GHLContact,
  CreateContactInput,
  GHLAppointment,
  Slot,
  BookingInput,
  PipelineStage,
} from './types';

const GHL_BASE_URL = 'https://services.leadconnectorhq.com';
const GHL_API_VERSION = '2021-07-28';

function createGHLClient(): AxiosInstance {
  const client = axios.create({
    baseURL: GHL_BASE_URL,
    headers: {
      Authorization: `Bearer ${config.ghl.apiKey}`,
      Version: GHL_API_VERSION,
      'Content-Type': 'application/json',
    },
    timeout: 15_000,
  });

  client.interceptors.response.use(
    (res) => res,
    (err: AxiosError) => {
      const status = err.response?.status ?? 0;
      const data = err.response?.data as Record<string, unknown> | undefined;
      logger.error('GHL API error', {
        status,
        url: err.config?.url,
        message: data?.message ?? err.message,
      });
      throw new Error(`GHL API ${status}: ${data?.message ?? err.message}`);
    }
  );

  return client;
}

const ghl = createGHLClient();

// ─── Contacts ────────────────────────────────────────────────────────────────

export async function createContact(data: CreateContactInput): Promise<GHLContact> {
  const res = await ghl.post('/contacts/', {
    ...data,
    locationId: config.ghl.locationId,
  });
  return res.data.contact as GHLContact;
}

export async function getContact(id: string): Promise<GHLContact> {
  const res = await ghl.get(`/contacts/${id}`);
  return res.data.contact as GHLContact;
}

export async function updateContact(id: string, data: Partial<GHLContact>): Promise<GHLContact> {
  const res = await ghl.put(`/contacts/${id}`, data);
  return res.data.contact as GHLContact;
}

export async function addContactTag(contactId: string, tag: string): Promise<void> {
  await ghl.post(`/contacts/${contactId}/tags`, { tags: [tag] });
  logger.info(`Tag added to contact ${contactId}: ${tag}`);
}

// ─── Pipeline / Opportunities ─────────────────────────────────────────────────

function stageIdForLabel(stage: PipelineStage): string {
  const stageMap: Record<PipelineStage, string> = {
    new: config.ghl.stages.new,
    contacted: config.ghl.stages.contacted,
    qualifying: config.ghl.stages.qualifying,
    hot: config.ghl.stages.hot,
    warm: config.ghl.stages.warm,
    booked: config.ghl.stages.booked,
    disqualified: config.ghl.stages.disqualified,
  };
  const id = stageMap[stage];
  if (!id) {
    logger.warn(`No stage ID configured for "${stage}" — skipping pipeline move`);
  }
  return id;
}

export async function moveToPipelineStage(contactId: string, stage: PipelineStage): Promise<void> {
  const stageId = stageIdForLabel(stage);
  if (!stageId) return;

  // Look for an existing opportunity for this contact first
  const searchRes = await ghl.get('/opportunities/search', {
    params: { location_id: config.ghl.locationId, contact_id: contactId },
  });

  const opportunities = searchRes.data?.opportunities as Array<{ id: string }> | undefined;

  if (opportunities && opportunities.length > 0) {
    await ghl.put(`/opportunities/${opportunities[0].id}`, {
      pipelineId: config.ghl.pipelineId,
      pipelineStageId: stageId,
    });
  } else {
    await ghl.post('/opportunities/', {
      pipelineId: config.ghl.pipelineId,
      locationId: config.ghl.locationId,
      name: 'New Lead',
      pipelineStageId: stageId,
      contactId,
      status: 'open',
    });
  }

  logger.info(`Contact ${contactId} moved to pipeline stage: ${stage}`);
}

export async function updateContactStage(
  contactId: string,
  pipelineId: string,
  stageId: string
): Promise<void> {
  const searchRes = await ghl.get('/opportunities/search', {
    params: { location_id: config.ghl.locationId, contact_id: contactId },
  });
  const opportunities = searchRes.data?.opportunities as Array<{ id: string }> | undefined;
  if (opportunities && opportunities.length > 0) {
    await ghl.put(`/opportunities/${opportunities[0].id}`, { pipelineId, pipelineStageId: stageId });
  }
}

export async function addNote(contactId: string, note: string): Promise<void> {
  await ghl.post(`/contacts/${contactId}/notes`, {
    body: note,
    userId: '',
  });
  logger.info(`Note added to contact ${contactId}`);
}

// ─── Messaging ────────────────────────────────────────────────────────────────

export async function sendSMS(contactId: string, message: string): Promise<void> {
  await ghl.post('/conversations/messages', {
    type: 'SMS',
    contactId,
    message,
  });
  logger.info(`SMS sent to contact ${contactId}: "${message.slice(0, 60)}..."`);
}

export async function sendEmail(
  contactId: string,
  subject: string,
  body: string
): Promise<void> {
  await ghl.post('/conversations/messages', {
    type: 'Email',
    contactId,
    subject,
    html: body,
  });
  logger.info(`Email sent to contact ${contactId}: subject="${subject}"`);
}

// ─── Calendar ─────────────────────────────────────────────────────────────────

export async function getAvailableSlots(
  calendarId: string,
  startDate: string,
  endDate: string
): Promise<Slot[]> {
  const res = await ghl.get(`/calendars/${calendarId}/free-slots`, {
    params: {
      startDate,
      endDate,
      timezone: 'America/Phoenix',
    },
  });
  return (res.data?.slots ?? []) as Slot[];
}

export async function bookAppointment(input: BookingInput): Promise<GHLAppointment> {
  const res = await ghl.post('/calendars/events/appointments', {
    calendarId: input.calendarId,
    locationId: input.locationId,
    contactId: input.contactId,
    startTime: input.startTime,
    endTime: input.endTime,
    title: input.title,
  });
  logger.info(`Appointment booked for contact ${input.contactId} at ${input.startTime}`);
  return res.data.appointment as GHLAppointment;
}
