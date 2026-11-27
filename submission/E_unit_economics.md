# E · Unit economics (≤ ½ page)

**Design choice that drives cost:** the LLM never forecasts and never writes user-facing text. Code does the math and reviewed templates carry the wording. The LLM does one job: labelling transactions whose narration is unclear (a P2P credit: reimbursement, loan from a friend, or salary? an unknown NACH: an EMI?). It runs as a nightly batch.

| Step | Model | Why | Calls / MAU / month | Tokens / call |
|---|---|---|---|---|
| Label unclear transactions | **Claude Haiku 5.5** via Batch API | Short classification with a fixed label set and JSON output, so a small model is enough. Nightly, so batch pricing (−50%) | **~12** (one batched call on nights with new unclear rows; known merchants hit a shared cache across all users) | ~1,400 in (≈800 cached instructions + ~10 rows + that counterparty's past labels) · ~150 out |
| Forecast, state, options, credit gate | None (deterministic code) | Same answer every run, testable, no made-up numbers | ~30 runs (daily) | — |
| Card and push wording | None (templates) | Regulated money copy is reviewed once, not generated per user | — | — |

**Cost per MAU** (assumed $1 = ₹88):
- LLM: 12 × (1,400 × $0.10 + 150 × $0.50)/1M × 50% batch = **$0.0013 ≈ ₹0.11**
- Infra: nightly engine run (~5 ms CPU × 30) + feature pipeline, logs and monitoring, allocated generously: **≈ ₹0.10**
- Push: existing FCM/APNs, about ₹0
- **Total ≈ ₹0.21 per MAU per month against the ₹2 cap (~10% of budget).** At 1M MAU: about ₹2.1L/month against a ₹20L budget.

**Stress tests:**
- No shared merchant cache (60 calls/MAU) and no batch: ~₹1.1. Still under the cap.
- Same volume on Sonnet 5.5 instead of Haiku: ~₹23, about 11× the cap. That's why model choice and caching are product decisions, not afterthoughts.

**If the cap became ₹0.50:** we're already under it. To get far below, cut in this order:
1. **Label lazily:** only for users whose forecast is within ~₹2,000 of a debit (about 20% of users). LLM cost falls to ~₹0.02.
2. Run the engine only on days with a new transaction or an upcoming debit, not every night.
3. Last resort: rules-only labelling. Unclear transactions are then treated as "unknown", which pushes more users to UNSURE. Safe, but less helpful.

**If model costs triple** (live-round scenario): LLM cost goes from ₹0.11 to ₹0.33, total ≈ ₹0.43. No change needed.
