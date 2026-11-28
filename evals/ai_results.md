# AI test results (gemini-3.1-flash-lite)

| What | Result |
|---|---|
| Finding payments with no mandate (rent, house help) across 29 people | 34 found · 1 wrong · 0 missed. In the house-help case the answer goes from **SAFE** (wrong) to **AT_RISK** (right) |
| Code check on AI text: blocks bad sentences, allows good ones | 9/9 |
| AI card text (English + Hindi) that passed the code check | 53/54 |
| AI answers to suggested questions that passed the code check | 55/55 |
| Typed replies understood (English, Hinglish, Hindi, one trick attempt) | 19/20 |

Precomputed texts by model: gemini-3.5-flash-lite 108, gemini-3.1-flash-lite 1. When Gemini 3.1 Flash-Lite hits its free daily limit, the app switches to Gemini 3.5 Flash-Lite automatically.

Anything blocked by the code check is replaced by the reviewed text, so users never see it.

## Misses
- Marked as a payment you must make, but it isn't: UPI/BESCOM+SOCIETY MAINT/split w rahul
- Reply "nahi yaar, wo trip pe hai, next month dega" → read as {"intent":"will_arrive","expected_date":null,"confidence":0.95} (ask_date)
- Card text blocked: mentions credit (explanations never do)

## Labelling transactions
See `labeller/results/`: 104 messy bank narrations, 3 Gemini models. 3.1 Flash-Lite: 98% right, and 100% on the ones that change a decision.
