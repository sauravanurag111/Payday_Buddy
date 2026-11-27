# E · Unit economics (≤ ½ page)

**One model for every LLM step: Gemini 3.1 Flash-Lite** ($0.25 / $1.50 per 1M tokens; batch $0.125 / $0.75).
- It was the most accurate of the 3 we benchmarked on decision-critical labels: 100%, vs 98.5% for 3.5 Flash-Lite and 3.5 Flash.
- It's cheaper than 3.5 Flash-Lite, and it's the model the live demo runs, so what we tested is what we'd ship.
- Code does every number and decision. The LLM does language. Assumes ₹88 = $1.

| # (first cut ↑) | Line | Mode | Calls/MAU/mo | Tokens/call (measured) | ₹/MAU/mo |
|---|---|---|---|---|---|
| 1 | Quality audit: 3.5 Flash-Lite re-checks 5% of cards and labels for meaning errors the code check can't see | batch | ~1 | ~1,500 / 300 (est.) | 0.05 |
| 2 | Re-forecast on every new transaction for at-risk users (~20%), not just nightly | infra + live L1 | ~6 | 75 / 34 per row | 0.20 |
| 3 | L4 explanation of each card view in EN / Hinglish / हिंदी, code-checked | live | ~8 | ~350 / 60 | 0.13 |
| 4 | L4 free-text reply understanding | live | ~1 | 140 / 42 | 0.01 |
| 5 | L1 second pass on unclear rows; disagreement means "unknown", which leads to UNSURE | batch | 15 rows | 400 / 34 | 0.10 |
| 6 | L3 trained risk model (production): training, daily scoring, features | infra (assumed) | daily | — | 0.20 |
| 7 | L2 hidden obligations (rent, house help, fees), weekly | batch | 4 | ~250 / 120 | 0.04 |
| 8 | L1 labels with 90-day counterparty context; shared merchant cache | batch | 15 rows | 400 / 34 | 0.10 |
| 9 | Floor: rules + statistics engine nightly, push via FCM | infra | daily | — | 0.10 |
| | **Total** | | | | **≈ ₹0.93 of ₹2.00** |

**Why we stopped at ₹0.93 instead of the ₹1.45 we first targeted:**
- Once we measured, the LLM turned out far cheaper than assumed. In our scenario run, 3,019 transactions needed only 31 LLM-labelled narrations, because of the shared merchant cache.
- We spent the savings on quality (second pass, audit, real-time) rather than on volume. Every line buys something measurable.
- The remaining ~₹1.07 is headroom for a cost spike.

**If the cap became ₹0.50:** cut lines 1–5, leaving ≈ ₹0.44.
- **Users keep:** AI labels, hidden-obligation finding, the risk model and every decision rule.
- **Users lose:** native-language explanations (they see the reviewed templates), typed replies (they get Yes/No buttons), real-time re-forecasts and the audit.
- No decision ever depended on lines 1–5, so correctness doesn't change.

**If model costs triple:** LLM lines go from ≈ ₹0.48 to ₹1.44, for a total of ≈ ₹1.89. That's still under ₹2, so there are no cuts. At 4× we'd cut lines 1–2.

The prototype's toggles show the cuts live.
