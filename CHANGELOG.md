# Changelog

## 1 Dec 2026: AI judge added
- **Split:** code rules decide *decision* and *safety*; an AI judge (Gemini 3.5 Flash-Lite, a different model from the writer) decides *meaning* and *spend answers*; the code rules cross-check those two and every disagreement is listed. Prompts in `ai/PROMPTS.md` §6, script `tools/run_ai_judge.js`, results `evals/ai_judge.json`. The judge is told the card's options are shown as buttons, so the text needn't repeat them.
- **Judge tested first on 14 known examples: 13/14.** The one miss is a label, not a miss: it flagged the real "₹500 left" bug as "misses a key fact" instead of "contradicts" (still a fail, so it would be caught).
- **Engine wording fix found while judging:** when the forecast goes below zero, the card printed "you'll have about ₹-488". It now says "your money runs out before 29 Nov, so the ₹3,200 payment would be ₹3,688 short" (T12; text regenerated).
- **AI layer: first run 20/25, now 25/25.** Judge and rules agree on 25/25 meanings and 12/12 spend answers.

## 1 Dec 2026: T20 now tests an irregular salary that isn't covered
- **T20 replaced:** "EMI and salary on almost the same day" used the same rule as T23 (EMI due on payday). The new T20 is an irregular salary where the worst case is **not** covered: "If your salary is late, your ₹3,200 bike EMI on 29 Nov could fall short", with "Keep ₹1,500 from your Pot ready" and a salary-late alert. No push, no loan. T14 still covers the irregular salary that is covered. Still 12 hold-back cases; rules first run stays 18/25 (the old T20 passed).
- The new T20's first AI check failed: the AI wrote "if your salary does not arrive first" and the checker only knew "doesn't arrive". The checker now accepts both. AI layer 25/25.
- The safety check no longer treats "credited" or "salary credit" (money arriving) as loan talk; "credit line" and "loan" are still blocked (unit test 9/9).

## 30 Nov 2026: the 25 scenarios also check the AI
- Each test case now also runs through the full pipeline (with the payments the AI found in the history) and checks the AI's words for that card: the decision is still right; the saved card text passes the safety check in English and Hindi; what the user sees (bold title + AI text) carries the right verdict, the AI text doesn't contradict it and only names options on the card; and "Can I spend ₹X?" answers agree with the engine's what-if. No AI calls: it checks the AI text the app shows. Code: `evals/ai_checks.js`.
- **First run of the AI checks: 20/25.** Four were the checker being too strict (it missed "will not cover", and judged the AI text without the title shown above it). One was real: when salary always lands on the same day, the engine wrote "anywhere between 1 Dec and 1 Dec", and the AI repeated it. Fixed the wording and regenerated 2 cards (4 calls). **Now 25/25.**
- The checks catch both bugs found by hand today: the salary-day text that suggested a Pot, and the "₹500 left" answer when the engine said ₹225 short.

## 30 Nov 2026: questions answer reliably
- Live AI answers could take about 7 seconds, but the app gave up after 6 and said "I can't answer right now". It now waits up to 15 seconds (12 for card text).
- "Can I spend ₹X?" now starts with the engine's verdict, written by code ("Spending ₹500 now would leave your ₹3,200 bike EMI on 29 Nov about ₹825 short"), so an AI answer can't drop it. The AI is also told never to contradict that verdict.
- On the Pay screen, a what-if adds to the payment being checked instead of replacing it.

## 30 Nov 2026: AI card text no longer repeats the title
- The title is shown in bold above the text, so the AI is now told to start with the reason. A code safety net drops an opening sentence that matches the title.
- All saved card text was regenerated (55 calls): 54 of 54 pass the code check.

## 30 Nov 2026: hidden-payment amounts refreshed
- The saved list of payments found without a mandate (rent, family support, house help) had amounts from an older version of the made-up data. Amounts and dates are worked out by code, so they were refreshed from the current data with no AI calls; the AI's must-pay judgement is unchanged. Only one card changes: Ritika's salary-day plan is now ₹27,000 (family support ₹18,000, matching her past payments), not ₹27,300.
- The salary-day card now says "including about ₹500 extra just in case", so the AI can mention the ₹500 without being blocked.

## 30 Nov 2026: every card lists this month's payments
- Every card, in every state, now ends with "This month's payments": each EMI, SIP, bill and detected payment of the salary cycle, one per line with its date and amount, tagged **Paid**, **Bounced**, **Due**, **Due · detected** or **Due · you added**. It used to show at most 3 upcoming payments, and none on some cards.

## 30 Nov 2026: salary-day plan reserves money instead of moving it
- **Before:** "Put ₹27,300 in a Pot". But EMIs and SIPs are debited from the savings account, so money in a Pot had to be moved back before each debit (or they'd bounce), and the AI rewrite dropped that sentence.
- **Now:** "Reserve ₹27,300 for this month's payments". Nothing moves; the money stays in the account, so every debit still goes through. It stops counting as safe to spend.
- **New `card.note`:** a line shown word for word under the card and never rewritten by AI, so a key fact can't be lost in a rewrite.

## 30 Nov 2026: "money may run out before payday"
- **New check:** when every payment is covered (or nothing is due), the app still checks whether everyday spending lasts until payday. If not, a calm in-app card: "your ₹900 lasts until about 27 Nov". First option: a daily limit, then the Pot. No loan and no alert, because no bounce is at stake. Gaps under ₹200 are ignored.
- **T25 replaced:** "SIP paused 2 days ago" used the same rule as T15 (mandate cancelled yesterday). The new T25 is "All payments done; money runs out before payday". Now 12 hold-back cases. First run stays 18/25 (the old T25 passed).
- A paused mandate is now described as "paused", not "cancelled".

## 30 Nov 2026: AutoGrow replaced, thresholds made personal
- **AutoGrow removed.** We couldn't confirm it in Jupiter's official material. The free options now use **Jewels redeemed as Instant Cash** and **redeeming a liquid fund**, offered only when the debit is 3+ days away, because fund money usually lands the next working day.
- **"Big spend" is now personal:** at least ₹1,000, at least 3× the person's usual daily spending, and at least 20% of the balance. It used to be a flat ₹3,000.
- **One-off payments are personal too:** kept out of the daily average only above ₹3,000 or 5× the person's usual spending day, whichever is higher.
- All 25 tests still pass, and every test card is unchanged. (The made-up users all spend about ₹300 a day, so their personal thresholds land on the floors.)

## 30 Nov 2026: cards stay in line after you act
- **Skipping a SIP now updates the card.** Before, the card still showed the old gap and still offered "Skip SIP".
- **Money owed to friends can't bounce, so it's no longer treated as the payment at risk.** The card now names the EMI, says how much more you'd need if you pay your friend first, and offers "Pay them part now, the rest after payday" before anything else. Still no loan for money owed to friends.
- **AI text keeps the ₹ sign** on every amount, and describes the ₹500 extra only as "just in case".

## 29 Nov 2026: per-person spending forecast
- **Everyday spending is now forecast per person:** their own average, adjusted for the week of their salary cycle and for weekends vs weekdays. It used to be one flat daily average.
- **Small monthly bills** (electricity, broadband, recharges) are placed on their due dates and kept out of the daily average.
- **The synthetic data now has realistic patterns:** busier weekends, more spending just after salary, and monthly bills.
- **The 25 test cases didn't change, and all 25 still pass.** Some rupee amounts in the app moved. Example: test T02 was "about ₹107 short" and is now "about ₹325 short", because this person spends more at weekends and 28 Nov is a Saturday. The test results spreadsheet (`evals/test-results.xlsx`) shows the new amounts.
- **A failed SIP is now described correctly:** no lender fee and no credit-score hit. For a UPI AutoPay SIP the instalment is just skipped; for a NACH SIP the bank may charge a return fee.

## 28 Nov 2026: first version
- The product, prototype, 25 test cases (first run 18/25, now 25/25) and docs.
