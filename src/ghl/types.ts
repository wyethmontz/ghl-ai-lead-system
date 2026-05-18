export interface GHLContact {
  id: string;
  locationId: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string;
  address1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  tags?: string[];
  customFields?: GHLCustomField[];
  source?: string;
  dateAdded?: string;
  dateUpdated?: string;
}

export interface GHLCustomField {
  id: string;
  value: string;
}

export interface CreateContactInput {
  firstName: string;
  lastName?: string;
  email?: string;
  phone: string;
  address1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  source?: string;
  tags?: string[];
  customFields?: GHLCustomField[];
}

export interface GHLOpportunity {
  id: string;
  name: string;
  pipelineId: string;
  pipelineStageId: string;
  contactId: string;
  status: string;
  monetaryValue?: number;
}

export interface GHLAppointment {
  id: string;
  calendarId: string;
  contactId: string;
  startTime: string;
  endTime: string;
  title: string;
  status: string;
  locationId: string;
}

export interface Slot {
  startTime: string;
  endTime: string;
  slotAvailabilityType?: string;
}

export interface BookingInput {
  calendarId: string;
  contactId: string;
  startTime: string;
  endTime: string;
  title: string;
  locationId: string;
}

export type PipelineStage =
  | 'new'
  | 'contacted'
  | 'qualifying'
  | 'hot'
  | 'warm'
  | 'booked'
  | 'disqualified';

export interface GHLSendMessageInput {
  type: 'SMS' | 'Email';
  contactId: string;
  message?: string;
  subject?: string;
  body?: string;
}

export interface GHLWebhookPayload {
  type: string;
  locationId: string;
  id?: string;
  contactId?: string;
  contact?: {
    id: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    email?: string;
  };
  body?: string;
  message?: string;
  phone?: string;
  from?: string;
  to?: string;
}
