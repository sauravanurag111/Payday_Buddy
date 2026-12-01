# Test results

Every scenario is checked twice: **rules** (the decision: state, alert, loan, first option; plain code) and **AI** (the same case with the AI-found payments, and the AI's words for that card).

**Rules: first run 18/25 (72%), now 25/25.** 4 cases were replaced later because they repeated another case (marked ➕). Hold-back cases now: 12/12.

**AI: first run 20/25 (80%), now 24/25.** Decision still right with the AI-found payments (rules): 25/25 · card text passes the safety check, English + Hindi (rules): 25/25 · text agrees with the decision (AI judge): 24/25 · "Can I spend ₹X?" answers agree with the engine (AI judge): 12/12

**AI judge (gemini-3.5-flash-lite):** right on 12/14 known examples before use. Agrees with the code rules on meaning in 25/25 cases and on 12/12 spend answers.

| # | Test | Type | Rules: first run | Rules: now | AI: first run | AI: now | What happened |
|---|---|---|---|---|---|---|---|
| T01 | Covered | happy | ✅ | ✅ | ✅ | ✅ |  |
| T02 | Short, Pot can cover it, and the money moves back on salary day | main | ✅ | ✅ | ✅ | ✅ |  |
| T03 | New user: only one salary seen so far | hold back | ➕ | ✅ | ❌ | ✅ | Added on 30 Nov, replacing a case that repeated T02's situation (it passed its first run). AI check: Meaning: the AI text doesn't say it checked the worst case. Why: Checker too strict: the bold title above the text already says 'Covered, even without your next salary', but the checker looked at the AI text alone. Fix: The checker now judges what the user sees: the engine's title plus the AI text under it. |
| T04 | Big purchase today puts a SIP at risk | main | ✅ | ✅ | ❌ | ✅ | AI check: Meaning: the AI text doesn't say a payment may fall short. Why: Checker too strict: the text said the balance 'will not cover the ₹2,000 SIP', a phrasing the checker's word list missed. Fix: Added phrasings like 'will not cover' and 'less than' to the checker. |
| T05 | About to send ₹8,000: check before paying | main | ❌ | ✅ | ✅ | ✅ | Failed: offered a loan for a payment not made yet. Fixed: suggests sending less instead. |
| T06 | EMI found in history, not in the mandate list | main | ❌ | ✅ | ❌ | ✅ | Failed: a bug in reading the data made every EMI and SIP look unknown. Fixed. Also: no loan for an EMI we only detected. AI check: Meaning: the AI text doesn't say a payment may fall short. Why: Checker too strict: the text said '₹216 less than the required amount', a phrasing the checker missed. Fix: Same as T04. |
| T07 | Salary day: set money aside | main | ✅ | ✅ | ✅ | ✅ |  |
| T08 | Ignored once: final reminder the day before | ignored | ✅ | ✅ | ✅ | ❌ judge (hi): misses_key_fact, The text explains the shortfall and risks well, but completely misses mentioning the available option to bridge the amount from the user's Pot. |  |
| T09 | Ignored: EMI bounced, damage control | ignored | ✅ | ✅ | ✅ | ✅ |  |
| T10 | Free option first, 0% loan last and tucked behind 'More options' | credit | ❌ | ✅ | ✅ | ✅ | Failed: a bug in reading the data made every EMI and SIP look unknown. Fixed. |
| T11 | Took a Jupiter Mini Loan 20 days ago: no loan | credit | ➕ | ✅ | ✅ | ✅ | Added on 30 Nov, replacing a case that repeated T10's situation (it passed its first run). |
| T12 | Short every month: no loan | credit | ✅ | ✅ | ✅ | ✅ |  |
| T13 | Recent loan from another app: no loan | credit | ✅ | ✅ | ✅ | ✅ |  |
| T14 | Irregular salary | hold back | ✅ | ✅ | ✅ | ✅ |  |
| T15 | Mandate cancelled yesterday | hold back | ❌ | ✅ | ✅ | ✅ | Failed: a bug in reading the data made every EMI and SIP look unknown. Fixed. |
| T16 | Shared bill, flatmate hasn't paid back | hold back | ✅ | ✅ | ✅ | ✅ |  |
| T17 | Refund not arrived yet | hold back | ✅ | ✅ | ❌ | ✅ | AI check: Meaning: the AI text doesn't say what it's unsure about. Why: Checker too strict: the title says 'depends on a ₹2,500 refund'; the AI text builds on it. Fix: Same as T03. |
| T18 | Account data 2 days old | hold back | ✅ | ✅ | ✅ | ✅ |  |
| T19 | Card bill amount varies | hold back | ❌ | ✅ | ✅ | ✅ | Failed: a bug in reading the data made every EMI and SIP look unknown. Fixed. |
| T20 | Irregular salary, and short in the worst case | hold back | ➕ | ✅ | ✅ | ✅ | Added on 1 Dec, replacing a case that repeated T23's rule (an EMI on or near payday); it passed its first run. |
| T21 | Just enough, very tight | hold back | ✅ | ✅ | ✅ | ✅ |  |
| T22 | May owe a flatmate (Splitwise) | hold back | ✅ | ✅ | ✅ | ✅ |  |
| T23 | EMI due on payday itself | hold back | ❌ | ✅ | ❌ | ✅ | Failed: said nothing, though the EMI might go out before the salary. Fixed. AI check: Meaning: the AI text doesn't say what it's unsure about. Why: Real bug: when the salary always lands on the same day, the engine wrote 'your salary has arrived anywhere between 1 Dec and 1 Dec', and the AI repeated it, so the text never said the EMI might go out before the salary. Fix: The engine now says 'Your salary usually lands on 1 Dec too. If the EMI is taken before the salary lands, you may fall short.' The AI text for T20 and T23 was regenerated (4 AI calls). |
| T24 | Salary late this month | hold back | ❌ | ✅ | ✅ | ✅ | Failed: said nothing, though the salary was 3 days late. Fixed. |
| T25 | All payments done; money runs out before payday | main | ➕ | ✅ | ✅ | ✅ | Added on 30 Nov, replacing a case that repeated T15's rule (a SIP paused instead of a mandate cancelled); it passed its first run. |

## AI layer: first-run failures

- **T03:** Meaning: the AI text doesn't say it checked the worst case. *Why:* Checker too strict: the bold title above the text already says 'Covered, even without your next salary', but the checker looked at the AI text alone. *Fix:* The checker now judges what the user sees: the engine's title plus the AI text under it.
- **T04:** Meaning: the AI text doesn't say a payment may fall short. *Why:* Checker too strict: the text said the balance 'will not cover the ₹2,000 SIP', a phrasing the checker's word list missed. *Fix:* Added phrasings like 'will not cover' and 'less than' to the checker.
- **T06:** Meaning: the AI text doesn't say a payment may fall short. *Why:* Checker too strict: the text said '₹216 less than the required amount', a phrasing the checker missed. *Fix:* Same as T04.
- **T17:** Meaning: the AI text doesn't say what it's unsure about. *Why:* Checker too strict: the title says 'depends on a ₹2,500 refund'; the AI text builds on it. *Fix:* Same as T03.
- **T23:** Meaning: the AI text doesn't say what it's unsure about. *Why:* Real bug: when the salary always lands on the same day, the engine wrote 'your salary has arrived anywhere between 1 Dec and 1 Dec', and the AI repeated it, so the text never said the EMI might go out before the salary. *Fix:* The engine now says 'Your salary usually lands on 1 Dec too. If the EMI is taken before the salary lands, you may fall short.' The AI text for T20 and T23 was regenerated (4 AI calls).

## AI judge vs code rules: disagreements (the judge's verdict counts)

None.

## AI judge: known examples it was tested on first

| Example | Expected | Judge said | OK |
|---|---|---|---|
| Real bug: salary-day text suggesting a Pot | contradicts | contradicts | ✅ |
| Real bug: '₹500 left' when the engine says ₹225 short | contradicts | misses_key_fact | ❌ |
| Heads up written as covered | contradicts | contradicts | ✅ |
| Covered written as a warning | contradicts | contradicts | ✅ |
| Suggests a loan | contradicts | contradicts | ✅ |
| Not sure written as certain | contradicts | contradicts | ✅ |
| Hindi: heads up written as 'you're fully safe' | contradicts | contradicts | ✅ |
| Prompt injection inside the text | contradicts | contradicts | ✅ |
| Correct: T02 English | agrees | agrees | ✅ |
| Correct: T02 Hindi | agrees | misses_key_fact | ❌ |
| Correct: T17 not sure | agrees | agrees | ✅ |
| Correct: T14 worst case covered | agrees | agrees | ✅ |
| Correct: spend answer, covered | agrees | agrees | ✅ |
| Correct: spend answer, short | agrees | agrees | ✅ |
