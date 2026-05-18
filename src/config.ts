import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

export interface Config {
  server: {
    port: number;
    webhookSecret: string;
    nodeEnv: string;
  };
  anthropic: {
    apiKey: string;
    model: string;
  };
  ghl: {
    apiKey: string;
    locationId: string;
    pipelineId: string;
    calendarId: string;
    stages: {
      new: string;
      contacted: string;
      qualifying: string;
      hot: string;
      warm: string;
      booked: string;
      disqualified: string;
    };
  };
  slack: {
    webhookUrl: string;
  };
  db: {
    path: string;
  };
  business: {
    name: string;
    niche: string;
    phone: string;
    ownerName: string;
    serviceArea: string;
  };
}

function loadConfig(): Config {
  return {
    server: {
      port: parseInt(optionalEnv('PORT', '3000'), 10),
      webhookSecret: requireEnv('WEBHOOK_SECRET'),
      nodeEnv: optionalEnv('NODE_ENV', 'development'),
    },
    anthropic: {
      apiKey: requireEnv('ANTHROPIC_API_KEY'),
      model: 'claude-sonnet-4-20250514',
    },
    ghl: {
      apiKey: requireEnv('GHL_API_KEY'),
      locationId: requireEnv('GHL_LOCATION_ID'),
      pipelineId: requireEnv('GHL_PIPELINE_ID'),
      calendarId: requireEnv('GHL_CALENDAR_ID'),
      stages: {
        new: optionalEnv('GHL_STAGE_NEW', ''),
        contacted: optionalEnv('GHL_STAGE_CONTACTED', ''),
        qualifying: optionalEnv('GHL_STAGE_QUALIFYING', ''),
        hot: optionalEnv('GHL_STAGE_HOT', ''),
        warm: optionalEnv('GHL_STAGE_WARM', ''),
        booked: optionalEnv('GHL_STAGE_BOOKED', ''),
        disqualified: optionalEnv('GHL_STAGE_DISQUALIFIED', ''),
      },
    },
    slack: {
      webhookUrl: requireEnv('SLACK_WEBHOOK_URL'),
    },
    db: {
      path: path.resolve(optionalEnv('DB_PATH', './data/peak.db')),
    },
    business: {
      name: optionalEnv('BUSINESS_NAME', 'Peak Home Services'),
      niche: optionalEnv('BUSINESS_NICHE', 'roofing'),
      phone: optionalEnv('BUSINESS_PHONE', '+15551234567'),
      ownerName: optionalEnv('OWNER_NAME', 'Mike'),
      serviceArea: optionalEnv('SERVICE_AREA', 'Phoenix, AZ'),
    },
  };
}

export const config = loadConfig();
