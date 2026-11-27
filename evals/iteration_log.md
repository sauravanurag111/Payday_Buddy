# Eval iteration log (honest record)

The 25 cases were frozen in commit `cc4f42e` before any engine code existed. Every run since then:

| Run | Pass | What happened | Type of change |
|---|---|---|---|
| 1 | 21/25 (84%) | E03, E07, E12, E14 failed. Root cause: the CSV writer used `\r\n` line endings, so `visible_to_jupiter` read as `True\r`. Every mandate looked invisible and was re-detected from history. | **Bug** (eval harness) |
| 2 | crash | Hold-back cases (E06, E13) crashed: a helper was used before it was defined. They had never run until then. | **Bug** (engine) |
| 3 | 24/25 | Traces showed spending estimated at ₹400–450/day with a ₹1,000 sd. Diwali shopping split into ₹2.5k payments slipped under the one-off filter. Fix: cap each day's spend at the 90th-percentile day. | **Model flaw** (engine) |
| 4 | 25/25 | E12: (a) the case says "short", but with the corrected spend estimate the generated balance wasn't short, so the S12 balance was lowered from ₹3,500 to ₹3,200 to match the case as written. (b) The case expects no credit for a debit we only *detected*, which the D2 rules didn't cover explicitly. Added rule 5b: no credit when the at-risk debit is inferred. | **Data fix** + **rule written down** |

## Why 25/25 should not be read as "done"
- The same person wrote the cases and the engine, so this is a **development set** we iterated against, not a test.
- The engine runs on **ground-truth transaction labels**. The LLM labelling step is not yet evaluated (see README).
- See `holdout/` for cases written blind and run once without fixes (if present).
