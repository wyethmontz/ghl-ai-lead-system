# AI Lead Qualification System

An AI-powered lead qualification and appointment booking system built on GoHighLevel, Claude AI, and n8n.

When a new lead comes in through GHL, the system automatically qualifies them via SMS conversation, scores them, and books appointments for hot leads — all without human intervention.

## How It Works

1. New contact created in GHL triggers a webhook
2. AI sends a personalized qualifying SMS within seconds
3. AI converses with the lead, asking qualifying questions
4. Lead is scored: Hot / Warm / Disqualified
5. Hot leads are sent available time slots and booked into the calendar
6. Slack notification fired when a hot lead books

## Tech Stack

- **Node.js + TypeScript** — webhook receiver and business logic
- **Claude AI (Anthropic)** — lead qualification and SMS conversation
- **GoHighLevel API v2** — contacts, pipelines, calendar, SMS
- **n8n** — workflow automation
- **SQLite (better-sqlite3)** — local lead and conversation storage
- **React + Vite** — live dashboard
- **Docker + Docker Compose** — containerized deployment

## Architecture

```
GHL Webhook → Node.js Backend → Claude AI → GHL API (SMS + Pipeline)
                    ↓
              SQLite Database
                    ↓
           React Dashboard (port 8080)
```

## Services

| Service | Port | Description |
|---|---|---|
| Backend API | 3000 | Webhook receiver + AI orchestration |
| Dashboard | 8080 | Live lead monitoring UI |
| n8n | 5678 | Workflow automation |

## Setup

### Prerequisites
- Docker + Docker Compose
- GoHighLevel account (sub-account with API access)
- Anthropic API key
- Slack webhook URL

### Installation

```bash
git clone https://github.com/wyethmontz/ghl-ai-lead-system
cd ghl-ai-lead-system
cp .env.example .env
# Fill in your credentials in .env
docker-compose up --build
```

### GHL Configuration

1. Create a Private Integration in GHL → Settings → Private Integrations
2. Create a pipeline with 7 stages (New, Contacted, Qualifying, Hot, Warm, Booked, Disqualified)
3. Create a calendar for appointment booking
4. Add webhook in GHL → Settings → Integrations → Webhooks pointing to `/webhook/ghl`

## Webhook Endpoints

```
POST /webhook/ghl        — New lead from GHL (ContactCreate / FormSubmission)
POST /webhook/sms-reply  — Inbound SMS reply from lead
GET  /api/leads          — All leads (dashboard)
GET  /api/daily-stats    — Today's stats (dashboard)
GET  /health             — Health check
```

## Environment Variables

See `.env.example` for all required variables.
