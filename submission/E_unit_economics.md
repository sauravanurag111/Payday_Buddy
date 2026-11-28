# E · Unit economics

**One model for every LLM step: Gemini 3.1 Flash-Lite** ($0.25 / $1.50 per 1M tokens; batch $0.125 / $0.75).
- Best of 3 benchmarked on decision-critical labels: 100%.
- Cheaper than 3.5 Flash-Lite, and it's the model the live demo runs.
- Code does every number and decision. Assumes ₹88 = $1. Token counts are measured.

| # (cut first ↑) | Line | Rate limit | Typical calls/MAU | ₹ typical | ₹ worst case (every limit maxed) |
|---|---|---|---|---|---|
| 1 | Quality audit: a stronger model re-checks 5% of cards and labels for errors in meaning | — | ~1 (batch) | 0.05 | 0.05 |
| 2 | **Ask about this card** (scoped Q&A; the engine computes any "what if", the AI only words it) | **10 questions / month** | 2 · ~600/80 tokens | 0.05 | 0.24 |
| 3 | **AI salary-day plan** ("ring-fence ₹7,500 for 2 EMIs; ₹18,000 safe to spend") | 1 / month | 1 · ~500/150 | 0.03 | 0.03 |
| 4 | Re-forecast on every new transaction for at-risk users, plus the check before a transfer | — | ~6 | 0.20 | 0.30 |
| 5 | AI-written card in the app's language (regenerated only when the card changes) | ≤ 15 / month | 8 · ~350/60 | 0.13 | 0.23 |
| 6 | Typed replies ("he'll pay on Sunday") | 5 / month | 1 · 140/42 | 0.01 | 0.04 |
| 7 | Second labelling pass on unclear rows (disagreement → "not sure") | — | 15 rows (batch) | 0.10 | 0.15 |
| 8 | Trained risk model in production (training, daily scoring) | — | daily | 0.20 | 0.20 |
| 9 | AI finds payments with no mandate (rent, house help), weekly | 4 / month | 4 (batch) | 0.04 | 0.04 |
| 10 | AI labels for unclear transactions, 90-day context, shared merchant cache | — | 15 rows (batch) | 0.10 | 0.15 |
| 11 | Floor: rules + statistics engine nightly, push via FCM | — | daily | 0.10 | 0.10 |
| | **Total** | | | **≈ ₹1.01** | **≈ ₹1.53 (< ₹2)** |

**Why not spend the full ₹2?**
- The rate limits are the design. Even if every user maxes every limit, cost stays under the cap, so we never need to cut a feature mid-month.
- The remaining ~₹0.47 is held for a cost spike rather than spent on features that don't change outcomes.

**What the next rupee would buy** (not built, priced when needed):
- Hindi and regional voice: read the card aloud, accept voice replies. This is for Tier-2/3 users like P2.
- A model that learns the best time to nudge each user.
- AI-drafted messages to the lender or a flatmate (sample shown to the owner; pending go-ahead).

**If the cap became ₹0.50:** cut lines 1–6, leaving ≈ ₹0.44.
- Users keep AI labels, hidden-payment finding, the risk model and every rule.
- They lose AI wording (reviewed templates instead), Q&A and typed replies (buttons instead).
- No decision changes, because none depended on lines 1–6.

**If model costs triple:** typical ≈ ₹2.0. Cut line 1 and halve the Q&A limit, which brings it back to ≈ ₹1.8.
