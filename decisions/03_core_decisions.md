# Core decisions (Anurag, 28 Nov 2026 ~00:00 IST, made before interviews)

| # | Decision | Chosen | Main reason |
|---|---|---|---|
| D1 | User + moment | A (mandate projected to fail, caught at T−5 to T−3) + B (salary-day "protect" lever) | Concrete, measurable harm; amount and date are facts |
| D2 | Credit line | **L2: options ranked by cost, credit last** | A 0% advance can be cheaper than a bounce; hiding it entirely is also a harm |
| D3 | AI split | **Code does the math, a small LLM labels transactions** | No made-up numbers; the same eval result every run; low cost |
| D4 | Won't build | 1) free-form AI chat 2) auto-moving money 3) forecasting across external banks | Each one is a way to be confidently wrong |
| D5 | Channel | Push + in-app card, at most 2 pushes per cycle | A stressed user may not open the app; spamming would be a harm |

## D2: the credit line, as testable rules
Credit (the Mini Loan only, 0%) can appear **only if all** of these hold:
1. The gap remains after every non-credit option: Pot, AutoGrow redemption, Super Pot, pausing a SIP, a top-up from the user's own other account.
2. The bounce cost the user would otherwise pay is higher than the cost of the advance.
3. The user hasn't taken any Jupiter credit in the last 2 salary cycles, and we see no loan disbursals from other lenders in the last 60 days.
4. The gap isn't recurring: projected short in fewer than 2 of the last 3 cycles. A recurring gap is a budget problem, and credit makes it worse.
5. The forecast is confident (state = AT_RISK, not UNSURE), and the debit at risk is a confirmed mandate, not one we only detected from history. We never offer credit on a guess.

And always:
- Never in a push notification or an AI explanation (guard-enforced). Never a pre-ticked option. Never the first option shown: if nothing free comes before it, the ₹0 "ask the lender for a new date" option is shown first.
- The amount is only what clears the debit, never the ₹500 safety buffer. *(Added 28 Nov after reviewing the live prototype: an earlier build offered ₹1,600 against a ₹901 shortfall.)*
- The Key Facts Statement is one tap away, and the 1-day cooling-off is respected (RBI Digital Lending Directions 2025).
- Personal loans and credit card cash are **never** shown by this feature, at any time.

## D3: who does what
- **Code (deterministic):** salary detection, next payday, balance projection, the confidence score, the state (SAFE / AT_RISK / UNSURE / HANDOFF), option ranking, the credit gate, notification caps.
- **LLM (small, cached per merchant):** labels unclear counterparties and narrations (salary vs reimbursement vs refund vs personal transfer vs loan disbursal), and flags likely shared expenses. It **never** produces a number or a state.
- **User-facing wording:** from reviewed templates with fields filled in. Money-and-credit wording is regulated, so it isn't generated freely at runtime.
