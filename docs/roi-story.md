# ROI Story — Why This System Exists

## The Problem (Before)

Mike owns Peak Home Services, a roofing company in Phoenix. Business is good — he gets 30–40 leads a month from Facebook ads, Google, and his website.

But here's what his days look like:

- Lead comes in at 11pm Saturday. Mike's asleep.
- Lead fills out the form, gets no response for 12+ hours.
- By Monday morning, they've already called 2 competitors.
- Mike calls anyway. No answer. Leaves a voicemail. Never hears back.

**The data on this is brutal:**
- 78% of customers buy from the first company that responds (Harvard Business Review)
- Odds of qualifying a lead drop 10x if you wait more than 5 minutes (InsideSales.com)
- The average home services company responds to leads in **47 hours**

On top of response time, Mike is manually calling every lead — even the bad ones. Renters. People who just want a ballpark price. Leads from outside his service area. He's spending 30–40% of his call time on leads that were never going to close.

---

## The Solution (After)

This system runs 24/7 and responds to every new lead within 60 seconds.

**What it does automatically:**
1. Sends a warm, conversational SMS as "Alex" from Peak Home Services
2. Qualifies the lead through a 5-question conversation (takes 5–10 minutes)
3. Scores the lead (HOT / WARM / COLD) based on responses
4. For HOT leads: sends 3 calendar slots, books the appointment on confirmation
5. For WARM leads: enrolls them in a 5-day email nurture sequence
6. For COLD leads: sends a graceful goodbye and tags them in GHL
7. Sends the owner a Slack message with a full pre-call brief before every booked call

**What changes for Mike:**
- He only calls leads that have already been qualified and are expecting his call
- He gets a 60-second pre-call brief so he knows exactly what to say before dialing
- He never loses a lead to a late-night form submission
- His sales rep's time goes to closing, not qualifying

---

## The Numbers

### Before the System

| Metric | Value |
|---|---|
| Leads/month | 35 |
| Response time | 4–8 hours avg |
| Qualification rate (of total leads) | ~40% |
| Leads worth calling (after manual review) | ~14 |
| Close rate on qualified leads | 35% |
| Deals/month | ~5 |
| Average job value (insurance roofing) | $14,000 |
| Monthly revenue | ~$70,000 |

### After the System

| Metric | Value |
|---|---|
| Leads/month | 35 (same) |
| Response time | <60 seconds, 24/7 |
| Qualification rate (same leads, better routing) | ~60% |
| Leads worth calling | ~21 |
| Close rate on qualified leads | 40% (better intel = better pitch) |
| Deals/month | ~8–9 |
| Average job value | $14,000 |
| Monthly revenue | ~$115,000–$125,000 |

### The Delta

**+3–4 extra closed jobs per month × $14,000 = $42,000–$56,000 additional monthly revenue**

Even being conservative — assume 2 extra jobs. That's **$28,000/month** on the same ad spend.

---

## Cost of the System

| Cost | Monthly |
|---|---|
| Anthropic Claude API | ~$30–60 (at 35 leads/month) |
| Hosting (VPS or cloud) | ~$20–40 |
| GHL subscription (you likely already have this) | ~$97–$297 |
| **Total** | **~$150–$400/month** |

**ROI: $28,000+ revenue gain / $400 cost = 70x return**

---

## The Pitch to a Home Services Business Owner

> "You're leaving money on the table every night you sleep. 
> I built a system that responds to every lead within 60 seconds, 
> filters out the tire-kickers automatically, and puts qualified, 
> pre-briefed appointments on your calendar — for less than you 
> spend on coffee each month."

---

## Why This Portfolio Project Matters

This isn't a CRUD app. It's a revenue-generating system that:

- Integrates with real business tools (GHL, Anthropic, Slack)
- Uses AI to handle a nuanced, multi-turn conversation
- Makes automated business decisions based on data
- Has a production-grade architecture (TypeScript strict, Docker, health checks)
- Is immediately deployable for any home services business

For a technical interviewer: this shows API integration depth, async workflow design, AI prompt engineering, and production-thinking.

For a business stakeholder: this shows you understand unit economics, can translate business problems to engineering solutions, and care about impact beyond the code.
