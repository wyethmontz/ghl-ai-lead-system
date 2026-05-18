# System Architecture

## Overview

The Peak Home Services AI system is built around three core loops:

1. **Lead Intake Loop**: Form submit → AI sends first qualifying SMS
2. **Conversation Loop**: Lead replies → AI continues qualifying → stores history
3. **Routing Loop**: Qualification complete → score → book/nurture/disqualify

Each loop is triggered by an inbound webhook, processes asynchronously (returns 200 immediately), and uses the database as the source of truth for conversation state.

---

## Component Map

### Entry Points

```
GHL Form Submit  ──→  n8n Webhook  ──→  POST /webhook/ghl
GHL Inbound SMS  ──→  n8n Webhook  ──→  POST /webhook/sms-reply
```

Both webhooks return 200 immediately. All processing happens in `setImmediate()` to avoid GHL timeout issues.

### Core Data Flow

```
/webhook/ghl
  └── handleNewLead()
        ├── createContact() via GHL API
        ├── createLead() in SQLite
        ├── moveToPipelineStage('contacted')
        ├── generateFirstMessage() — seeds conversation history
        ├── sendSMS() via GHL API
        └── updateLead({ status: 'qualifying' })

/webhook/sms-reply
  └── handleInboundSMS()
        ├── getLeadByPhone() or getLeadByGhlId()
        ├── runQualifier()
        │     ├── addMessage(leadId, 'user', message)  — persist inbound
        │     ├── getConversationForClaude(leadId)     — full history
        │     ├── Claude API call (messages + system prompt)
        │     ├── extractQualificationBlock()           — parse JSON block
        │     ├── addMessage(leadId, 'assistant', text) — persist reply
        │     └── updateLead() if extraction found data
        ├── sendSMS() with Claude's response
        └── if qualificationComplete → runRoutingWorkflow()
```

### Routing Decision Tree

```
runRoutingWorkflow(leadId)
  └── scoreLead()
        ├── is_homeowner? (+3 / -2)
        ├── insurance_claim? (+3 / +1)
        ├── preferred_time set? (+2)
        ├── urgency keywords in issue? (+2)
        ├── negative keywords? (-3)
        └── ghost penalty? (-2)

  Score 8–10 → runBookingWorkflow()
  Score 5–7  → runNurtureWorkflow()
  Score 1–4  → runDisqualifyWorkflow()
```

### Booking Flow

```
runBookingWorkflow()
  ├── moveToPipelineStage('hot')
  ├── getAvailableSlots(calendarId, today, +3 days)
  ├── sendSMS() with 3 slot options
  └── [lead replies "1", "2", or "3"]
        └── confirmBooking(slotIndex)
              ├── bookAppointment() via GHL Calendar API
              ├── moveToPipelineStage('booked')
              ├── sendSMS() confirmation to lead
              ├── generatePreCallSummary() via Claude
              ├── addNote() to GHL contact
              └── sendSlackMessage() with full brief to owner
```

---

## Database Schema

```sql
leads (
  id              INTEGER PRIMARY KEY,
  ghl_contact_id  TEXT UNIQUE,       -- GHL contact ID for API calls
  name, phone, email                 -- contact info
  niche           TEXT,              -- roofing|hvac|solar|plumbing|pest-control
  status          TEXT,              -- new|qualifying|hot|warm|cold|booked|disqualified
  score           INTEGER,           -- 1–10
  score_label     TEXT,              -- hot|warm|cold|unscored
  -- Qualification data extracted by Claude:
  issue_summary   TEXT,
  insurance_claim INTEGER,           -- 0 or 1 (SQLite has no bool)
  is_homeowner    INTEGER,           -- 0 or 1
  roof_age        TEXT,
  preferred_time  TEXT
)

conversations (
  id       INTEGER PRIMARY KEY,
  lead_id  INTEGER → leads.id,
  role     TEXT CHECK(role IN ('user','assistant','system')),
  message  TEXT,
  timestamp TEXT
)

bookings (
  id                   INTEGER PRIMARY KEY,
  lead_id              INTEGER → leads.id,
  appointment_time     TEXT,          -- JSON array of ISO strings (pending selection)
  calendar_id          TEXT,
  ghl_appointment_id   TEXT UNIQUE,   -- set after GHL confirms
  confirmed            INTEGER        -- 0 or 1
)
```

---

## AI Prompt Engineering

### Qualification Extraction

Claude is instructed to output a structured JSON block at the end of the qualifying conversation:

```
<QUALIFICATION_COMPLETE>
{
  "issue_summary": "...",
  "roof_age": "...",
  "insurance_claim": true/false,
  "is_homeowner": true/false,
  "preferred_time": "..."
}
</QUALIFICATION_COMPLETE>
```

The qualifier strips this block before sending the SMS response, so leads never see it. This approach keeps the conversation natural while giving us machine-readable structured output without a separate extraction call.

### Why This Works Better Than Tool Use

Using a hidden marker block (instead of Anthropic's tool_use) has two advantages:
1. The model can complete the conversation AND output data in a single turn
2. We avoid extra API calls for a "finalize qualification" step

The downside is fragile JSON parsing — handled by wrapping in try/catch with a fallback.

---

## Error Handling Philosophy

- **Webhooks always return 200** — GHL will retry if it gets an error, causing double-processing
- **GHL API errors are thrown** — logged with context, bubble up to the webhook handler
- **Slack failures are swallowed** — never let a notification crash a business workflow
- **Claude API errors are thrown** — if AI fails, the whole turn fails (preferable to sending garbled SMS)
- **SQLite is synchronous** — better-sqlite3 uses sync API, no async complexity in DB layer

---

## Security Considerations

- Webhook signature validation via HMAC-SHA256 (`x-ghl-signature` header)
- All secrets in environment variables, never in code
- Helmet.js for security headers
- CORS restricted to same-origin in production
- Non-root Docker user (`appuser`)
- Input validation on all webhook payloads before processing
