# Decision 1: who the feature is for, and the one moment we design for

Status: **OPEN. Anurag decides after the P4/P5 interviews.**

## Two lenses to choose by
1. **Is the harm concrete and measurable?** The brief names bounces, late fees and panic loans. A bounce costs ₹250–550 + GST at the bank, plus the lender's fee, and reaches the credit score within about 2–3 weeks.
2. **Can we be right?** Constraint 1 says wrong answers cost money, so we should prefer moments where the inputs are *known facts* (mandate amount and date, the 24h pre-debit notice, the balance) rather than predictions.

## Options

### A. "A known debit is about to fail" (the mandate-shortfall moment)
- **Who:** salaried users on a Jupiter salary account with at least one EMI or UPI AutoPay mandate. Typically 22–32 years old, earning ₹25k–60k, with a thin buffer: their lowest balance in a cycle is below one week of spending.
- **Moment:** the first day a mandate due before payday is *projected to fail*, while there are still 2 or more working days to act. That's T−3 to T−5, before the 24h pre-debit notice, which comes too late to fix much.
- **Pros:**
  - Clear, measurable harm, and "bounces avoided" is a clean metric.
  - The amount and date are facts, so confidence is high where it matters.
  - Uses existing Jupiter parts: AutoPay data, Pots, Notification Centre, the Mini Loan question.
- **Cons:**
  - Narrower: it misses people who are stressed but have no mandates.
  - Needs the full mandate list, and NPCI OC-223 rollout is still partial. That gap becomes a natural "I'm not sure" case.
- **Interviews that would break it:** H2 (people already know their debits; they just lack money). That would shift us from *warning* to *options*.

### B. "Salary-day allocation" (the moment salary lands)
- **Who:** the same users, reached on salary day.
- **Moment:** salary credited, and we suggest setting aside the money already committed (EMIs, rent, SIPs) into a Pot before spending starts.
- **Pros:** prevents the problem rather than reacting to it; gives the user the most options; fits H1 if stress really starts at rent day.
- **Cons:**
  - Reads like a generic budgeting feature.
  - The benefit is spread over the month and hard to attribute ("which bounce did we prevent?").
  - Weaker "AI" story.
- **Interviews that would break it:** if people say salary day already feels fine and the panic only comes late.

### C. "About to panic-borrow" (the borrow-intent moment)
- **Who:** a user in the last 10 days of their cycle who opens a loan page, a card cash option or the Mini Loan screen.
- **Moment:** the decision to borrow.
- **Pros:** takes the credit trap head-on, which makes for a strong judgement story.
- **Cons:**
  - Reactive: it comes after the stress.
  - Small audience.
  - Sits directly on Jupiter's revenue, which makes it hard to launch internally.
- **Best used as:** a *guardrail inside A*, not as the main moment.

### D. "Card-due juggler" (P3 profile)
- **Cons:** Jupiter sees external cards only through Account Aggregator, which lags. CRED already owns this job. Low fit with "salaried, last 7–10 days".
- **Use:** an input to the forecast (card dues as a debit), not the moment itself.

## Claude's read (not a decision)
A as the core moment, B as an optional upstream lever ("protect this EMI in a Pot"), and C's logic built in as the credit line. The interviews should confirm or break this, specifically H1, H2 and H6.

---
## DECIDED (Anurag, 27 Nov 2026, 23:3x IST): A + B as a support lever
- Core moment: **A**, a mandate due before payday is projected to fail, caught 3–5 days ahead.
- Support lever: **B**, on salary day an optional "protect this EMI" action that sets aside committed money in a Pot.
- The interviews may adjust timing, wording and which options we show. Changes will be logged as separate commits that cite the interview.
