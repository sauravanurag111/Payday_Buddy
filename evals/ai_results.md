# AI-layer eval — gemini-3.1-flash-lite — 2026-11-27T20:48Z

| Layer | Result |
|---|---|
| L2 hidden obligations (23 personas) | 27 found · 1 false positives · 0 missed · S26: **SAFE without L2 → AT_RISK with L2** |
| L4 guard unit tests (bad text must be caught, good text passed) | 10/10 |
| L4 explanations passing the number/phrase guard | 53/53 (first guard version: 50/53; its 3 rejections were false alarms on "credit report", guard fixed) |
| L4 reply understanding (EN/Hinglish/Hindi + 1 injection) | 19/20 |
| Tokens | 96 calls · avg 263 in / 66 out |

## Rejected explanations
- none after the guard fix

## Reply failures
- "nahi yaar, wo trip pe hai, next month dega" → {"intent":"will_arrive","expected_date":null,"confidence":0.95} → ask_date (expected [false])

## Notes
- L2's single false positive: S08's monthly "BESCOM + society maintenance, split w rahul" was flagged as **rent**. It is a real monthly obligation but mislabelled, and half of it is reimbursed. It falls after payday, so it doesn't change any forecast.
- Reply failure: "nahi yaar, wo trip pe hai, next month dega" was read as will_arrive with no date, so code asked for a date instead of ruling it out. Safe (it stays UNSURE), but the model missed "next month". Fix idea: tell the prompt that "next month" means a date after payday.
- The guard checks numbers, reassurance and credit talk. It does NOT check meaning (e.g. tense: "was processed" for a future debit). That's why line 1 of the cost model is a 5% quality audit by a stronger model.
