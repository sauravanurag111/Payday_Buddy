# What it costs to run

**Target:** under ₹2 per monthly user, at 1 million users.

**Model:** Gemini 3.1 Flash-Lite, for every AI step.
- It was the best of the 3 models we tested at labelling transactions: 100% on the ones that change a decision.
- It's cheaper than the newer 3.5 Flash-Lite.

**Price:** $0.25 per million words-in-pieces ("tokens") read and $1.50 per million written. That's half when run overnight in batches. We use ₹93 = $1, and token counts are measured.

How to read the table: **"How often"** is how many times the AI does that job for one user in a month. A **token** is a small piece of a word (about ¾ of a word), and the AI is priced per token read and written.

| # | What the AI does | How often (per user, per month) | Size of each request (tokens in / out) | ₹ per user per month (usual) | ₹ (if everyone hits every limit) |
|---|---|---|---|---|---|
| 1 | Spot checks: a stronger model re-reads 5% of cards | about 1 card | 1,500 / 300 | 0.06 | 0.06 |
| 2 | Answers questions about the card | about 2 questions (limit 10) | 600 / 80 | 0.05 | 0.25 |
| 3 | Salary-day plan | 1 (limit 1) | 500 / 150 | 0.03 | 0.03 |
| 4 | Re-check after each new transaction (at-risk users) and before big payments | about 6 re-checks | 75 / 34 per transaction | 0.20 | 0.30 |
| 5 | Writes the card in the app's language (only when the card changes) | about 8 card updates (limit 15) | 350 / 60 | 0.13 | 0.25 |
| 6 | Understands typed replies | about 1 reply (limit 5) | 140 / 42 | 0.01 | 0.05 |
| 7 | Second look at unclear transactions | about 15 transactions | 400 / 34 per transaction | 0.105 | 0.16 |
| 8 | Trained risk model (production; no LLM) | every night | — | 0.20 | 0.20 |
| 9 | Finds payments with no mandate | 4 (once a week) | 250 / 120 | 0.05 | 0.05 |
| 10 | Labels unclear transactions (known shops come from a shared list, so only about 15 of a user's ~60 monthly transactions need the AI) | about 15 transactions | 400 / 34 per transaction | 0.105 | 0.16 |
| 11 | Basic rules, overnight run, notifications (no LLM) | every night | — | 0.10 | 0.10 |
| | **Total** | | | **≈ ₹1.04** | **≈ ₹1.61** |

**Why not spend the full ₹2?** The limits are what keep us safe. Even if every user hit every limit, we'd stay under ₹2, so we'd never have to switch a feature off mid-month.

**What the next rupee would buy:**
- Hindi and regional voice: read the card aloud, accept spoken replies.
- Learning the best time to send each person a nudge.
- Drafting messages to a lender or a flatmate.

**If the limit dropped to ₹0.50:** switch off lines 1–7, which brings it to about ₹0.46.
- People keep everything that decides the answer.
- They lose the AI-written card (they see the reviewed text), questions and typed replies (they get buttons instead), the real-time re-check, and the second look at unclear transactions.

**If AI prices tripled:** about ₹2.2. Drop line 1 and halve the question limit, which brings it back to about ₹1.9.
