# What it costs to run

**Target:** under ₹2 per monthly user, at 1 million users.

**Model:** Gemini 3.1 Flash-Lite, for every AI step.
- It was the best of the 3 models we tested at labelling transactions: 100% on the ones that change a decision.
- It's cheaper than the newer 3.5 Flash-Lite.

**Price:** $0.25 per million words-in-pieces ("tokens") read and $1.50 per million written. That's half when run overnight in batches. We use ₹88 = $1, and token counts are measured.

| # | What | Limit per user | ₹ per user per month (usual) | ₹ (if everyone uses every limit) |
|---|---|---|---|---|
| 1 | Spot checks: a stronger model re-reads 5% of cards | — | 0.05 | 0.05 |
| 2 | Questions about your card | 10 a month | 0.05 | 0.24 |
| 3 | Salary-day plan | 1 a month | 0.03 | 0.03 |
| 4 | Re-check after every new transaction (for people at risk) and before big payments | — | 0.20 | 0.30 |
| 5 | Card written in your app's language (only when the card changes) | 15 a month | 0.13 | 0.23 |
| 6 | Understanding typed replies | 5 a month | 0.01 | 0.04 |
| 7 | Second look at unclear transactions | — | 0.10 | 0.15 |
| 8 | A trained risk model (in production) | — | 0.20 | 0.20 |
| 9 | Finding payments with no mandate | weekly | 0.04 | 0.04 |
| 10 | Labelling unclear transactions (known shops come from a shared list) | — | 0.10 | 0.15 |
| 11 | Basic rules, overnight run, notifications | — | 0.10 | 0.10 |
| | **Total** | | **≈ ₹1.01** | **≈ ₹1.53** |

**Why not spend the full ₹2?** The limits are what keep us safe. Even if every user hit every limit, we'd stay under ₹2, so we'd never have to switch a feature off mid-month.

**What the next rupee would buy:**
- Hindi and regional voice: read the card aloud, accept spoken replies.
- Learning the best time to send each person a nudge.
- Drafting messages to a lender or a flatmate.

**If the limit dropped to ₹0.50:** switch off lines 1–7, which brings it to about ₹0.44.
- People keep everything that decides the answer.
- They lose the AI-written card (they see the reviewed text), questions and typed replies (they get buttons instead), the real-time re-check, and the second look at unclear transactions.

**If AI prices tripled:** about ₹2.1. Drop line 1 and halve the question limit, which brings it back to about ₹1.9.
