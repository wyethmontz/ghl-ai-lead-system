# Loom Demo Script — Peak Home Services AI System
## 10-Minute Walkthrough

---

### [0:00–0:45] Hook — What You're About to See

> "Most home services businesses lose 40% of their leads simply because they can't respond fast enough. I built a system that fixes this — it responds to every lead within 60 seconds, qualifies them automatically through a real SMS conversation, scores them, and books the hot ones on the calendar. All without the owner lifting a finger.
>
> Let me show you how it works."

**Show:** The dashboard home screen. Walk across the kanban board — point out the columns.

---

### [0:45–2:30] The Lead Experience — Watch It Happen Live

> "Let me simulate a new lead coming in. I'll use the test webhook endpoint."

**Do:** Open a terminal and run:
```bash
curl -X POST http://localhost:3000/webhook/ghl \
  -H "Content-Type: application/json" \
  -H "x-ghl-signature: YOUR_SECRET" \
  -d '{"type":"ContactCreate","locationId":"loc_123","contact":{"id":"demo_001","name":"Sarah Johnson","firstName":"Sarah","lastName":"Johnson","phone":"+16025551234","email":"sarah@demo.com"}}'
```

**Show:** The terminal logs in real time — watch the system:
1. Create the contact in GHL
2. Save to SQLite
3. Generate the opening message
4. Send the SMS

> "In under 2 seconds, Sarah got this text on her phone."

**Show:** The SMS text on screen (pre-prepared screenshot or phone).

---

### [2:30–5:00] The Conversation — Claude Qualifies the Lead

> "Now let's say Sarah replies. I'll simulate her responses."

**Do:** Send a series of reply webhooks and show the conversation building in real time on the dashboard.

**Simulate this exchange:**
```
Sarah: "I noticed some shingles fell off after the storm last week"
→ [AI]: "Oof, storm damage can escalate fast! Roughly how old is the roof?"

Sarah: "Built in 2010 so maybe 14 years?"
→ [AI]: "Good to know. Are you planning to file through insurance or pay out of pocket?"

Sarah: "Insurance — we pay enough for it!"
→ [AI]: "Smart! And are you the homeowner making the call on repairs?"

Sarah: "Yes, it's our house"
→ [AI]: "Perfect! What's the best time for a free inspection this week?"

Sarah: "Mornings work, like before noon"
→ [AI scores HOT, sends 3 calendar slots]
```

> "The whole conversation took 8 minutes. Notice Claude only asks one question at a time and sounds completely human."

**Show:** The lead card moving from 'Qualifying' → 'Hot' in the kanban view.

---

### [5:00–6:30] Booking Flow — Calendar Slot Selection

> "Once qualified as hot, the system automatically sends 3 available inspection slots."

**Show:** The booking SMS screenshot.

> "Sarah replies '2' — that's it. Let's watch what happens."

**Do:** Send the `2` reply webhook.

**Show:** 
- The GHL calendar getting the appointment (or show the mock confirmation)
- The `Booked` column in the kanban board getting the card
- The **Slack notification** arriving in real time

> "The owner, Mike, just got this in Slack — before he's even dialed Sarah."

---

### [6:30–8:00] Pre-Call Brief — Walk Through the Summary

> "Click on Sarah's card and open the pre-call brief."

**Show the brief:**
- Name, phone, score (9/10)
- Issue summary: storm damage, missing shingles
- Insurance claim: Yes
- Suggested talking points

> "In 60 seconds, Mike knows everything he needs to close this call: it's an insurance job, she's motivated, she's available mornings. Compare that to calling a lead cold — you have no idea what you're walking into."

---

### [8:00–9:00] Cold Lead — Graceful Disqualification

> "Not every lead is a fit. Let's see what happens with a renter."

**Simulate:** A lead that says "I'm renting the place" during qualification.

**Show:** 
- The lead getting scored cold
- The automated goodbye SMS: "Thanks for reaching out! Since you're renting, you'd want to loop in your landlord..."
- The lead moving to the Disqualified column in GHL

> "The system handles this gracefully — no awkward calls, no wasted time. Mike only calls homeowners who are ready to buy."

---

### [9:00–9:45] Metrics & Daily Report

> "Here's the metrics bar. Every morning at 8am, the owner gets a Slack summary."

**Show:** MetricsBar — leads today, qualified %, booked count.

**Show:** The n8n daily report workflow.

---

### [9:45–10:00] Close

> "The whole system — lead in, qualified lead on the calendar with a pre-call brief — runs without any manual work. Built with TypeScript, Claude, GoHighLevel, and Docker.
>
> For a roofing company doing 35 leads a month, closing 2–3 extra jobs from better response time and qualification is worth $28,000–$42,000 in additional revenue. The system costs less than $400 a month to run.
>
> The code is on GitHub. The README has a 5-command quick start."

---

## Tips for Recording

- Use a clean browser window, no other tabs visible
- Have the terminal and dashboard side by side
- Pre-seed the DB with 8–10 realistic leads across different stages for the kanban demo
- Have the Slack channel open so the notification lands live during recording
- Speak at 80% normal speed — you know this system, viewers don't
