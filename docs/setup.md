# Setup Guide

## Prerequisites

- Node.js 20+
- Docker + Docker Compose
- A GoHighLevel account with API access
- An Anthropic API key
- A Slack workspace with an Incoming Webhook configured

---

## Step 1: Clone and Install

```bash
git clone <your-repo-url> peak-home-services
cd peak-home-services
npm install
```

---

## Step 2: Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and fill in:

| What to fill | Where to find it |
|---|---|
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys |
| `GHL_API_KEY` | GHL → Settings → Integrations → API Keys |
| `GHL_LOCATION_ID` | GHL URL when in a sub-account: `app.gohighlevel.com/location/**THIS_ID**/...` |
| `GHL_PIPELINE_ID` | GHL API: `GET /pipelines?locationId=YOUR_LOC_ID` |
| `GHL_CALENDAR_ID` | GHL → Calendars → click your calendar → URL has the ID |
| `GHL_STAGE_*` | GHL API: `GET /pipelines/YOUR_PIPELINE_ID` → look at stages array |
| `SLACK_WEBHOOK_URL` | api.slack.com → Your Apps → Incoming Webhooks → Add New Webhook |

---

## Step 3: Get GHL Pipeline Stage IDs

Run this from your terminal to get stage IDs:

```bash
curl -X GET "https://services.leadconnectorhq.com/pipelines/YOUR_PIPELINE_ID" \
  -H "Authorization: Bearer YOUR_GHL_API_KEY" \
  -H "Version: 2021-07-28"
```

Map the returned stage names/IDs to the env variables in `.env`.

---

## Step 4: Run the System

### Option A: Docker (Recommended for Production)

```bash
docker-compose up --build
```

Services start at:
- App: `http://localhost:3000`
- Dashboard: `http://localhost:8080`
- n8n: `http://localhost:5678`

### Option B: Local Development

```bash
# Terminal 1 — Backend
npm run dev

# Terminal 2 — Dashboard
cd dashboard && npm run dev
```

---

## Step 5: Configure n8n Webhooks

1. Open n8n at `http://localhost:5678`
2. Create a new workflow → Import from File
3. Import each JSON from `n8n/workflows/`
4. Activate each workflow

**Copy the n8n webhook URLs** for the two trigger workflows. They'll look like:
```
http://localhost:5678/webhook/ghl-lead-intake
http://localhost:5678/webhook/ghl-sms-reply
```

---

## Step 6: Configure GHL Webhooks

### Form Submission Webhook
1. GHL → Sites → Your Form → Settings
2. Set webhook URL: `http://YOUR_PUBLIC_IP:5678/webhook/ghl-lead-intake`

### Inbound SMS Webhook
1. GHL → Settings → Integrations → Webhooks
2. Add webhook: `http://YOUR_PUBLIC_IP:5678/webhook/ghl-sms-reply`
3. Event: `InboundMessage`

> **Note**: GHL needs a public URL. For local development, use [ngrok](https://ngrok.com):
> ```bash
> ngrok http 5678
> ```
> Use the ngrok URL in GHL webhook settings.

---

## Step 7: Test It

```bash
# Simulate a new lead
curl -X POST http://localhost:3000/webhook/ghl \
  -H "Content-Type: application/json" \
  -H "x-ghl-signature: $(echo -n '{"type":"ContactCreate"}' | openssl dgst -sha256 -hmac YOUR_WEBHOOK_SECRET | cut -d' ' -f2)" \
  -d '{"type":"ContactCreate","locationId":"test","contact":{"id":"test_001","name":"Test User","phone":"+15555555555","email":"test@example.com"}}'
```

Check:
- [ ] Lead appears in dashboard
- [ ] SMS sent in GHL
- [ ] Lead in "Qualifying" pipeline stage

---

## Troubleshooting

**"Missing required environment variable"**
→ Check your `.env` file. Every `requireEnv()` variable must be set.

**GHL API 401 errors**
→ Your `GHL_API_KEY` is wrong or expired. Regenerate in GHL settings.

**Claude not responding**
→ Check `ANTHROPIC_API_KEY` is valid and has credits.

**Webhook signature validation failing**
→ In development, set `NODE_ENV=development` to skip validation.
→ In production, ensure the same `WEBHOOK_SECRET` is in both `.env` and n8n env.

**n8n can't reach app server**
→ In Docker, services communicate by container name (`http://app:3000`).
→ In local dev, use `http://localhost:3000`.
