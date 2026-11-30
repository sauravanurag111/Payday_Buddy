# Test results

**First run: 18/25 (72%). Now: 25/25.** 3 cases were replaced later because they repeated another case (marked ➕). Hold-back cases now: 12/12.

**AI layer, checked in every scenario: 25/25.** Decision still right with the AI-found payments: 25/25 · AI card text passes the safety check (English + Hindi): 25/25 · AI text agrees with the decision: 25/25 · "Can I spend ₹X?" answers agree with the engine: 12/12

| # | Test | Type | First run | Decision now | AI layer now | What happened |
|---|---|---|---|---|---|---|
| T01 | Covered | happy | ✅ | ✅ | ✅ |  |
| T02 | Short, Pot can cover it, and the money moves back on salary day | main | ✅ | ✅ | ✅ |  |
| T03 | New user: only one salary seen so far | hold back | ➕ | ✅ | ✅ | Added on 30 Nov, replacing a case that repeated T02's situation (it passed its first run). |
| T04 | Big purchase today puts a SIP at risk | main | ✅ | ✅ | ✅ |  |
| T05 | About to send ₹8,000: check before paying | main | ❌ | ✅ | ✅ | Failed: offered a loan for a payment not made yet. Fixed: suggests sending less instead. |
| T06 | EMI found in history, not in the mandate list | main | ❌ | ✅ | ✅ | Failed: a bug in reading the data made every EMI and SIP look unknown. Fixed. Also: no loan for an EMI we only detected. |
| T07 | Salary day: set money aside | main | ✅ | ✅ | ✅ |  |
| T08 | Ignored once: final reminder the day before | ignored | ✅ | ✅ | ✅ |  |
| T09 | Ignored: EMI bounced, damage control | ignored | ✅ | ✅ | ✅ |  |
| T10 | Free option first, 0% loan last and tucked behind 'More options' | credit | ❌ | ✅ | ✅ | Failed: a bug in reading the data made every EMI and SIP look unknown. Fixed. |
| T11 | Took a Jupiter Mini Loan 20 days ago: no loan | credit | ➕ | ✅ | ✅ | Added on 30 Nov, replacing a case that repeated T10's situation (it passed its first run). |
| T12 | Short every month: no loan | credit | ✅ | ✅ | ✅ |  |
| T13 | Recent loan from another app: no loan | credit | ✅ | ✅ | ✅ |  |
| T14 | Irregular salary | hold back | ✅ | ✅ | ✅ |  |
| T15 | Mandate cancelled yesterday | hold back | ❌ | ✅ | ✅ | Failed: a bug in reading the data made every EMI and SIP look unknown. Fixed. |
| T16 | Shared bill, flatmate hasn't paid back | hold back | ✅ | ✅ | ✅ |  |
| T17 | Refund not arrived yet | hold back | ✅ | ✅ | ✅ |  |
| T18 | Account data 2 days old | hold back | ✅ | ✅ | ✅ |  |
| T19 | Card bill amount varies | hold back | ❌ | ✅ | ✅ | Failed: a bug in reading the data made every EMI and SIP look unknown. Fixed. |
| T20 | EMI and salary on almost the same day | hold back | ✅ | ✅ | ✅ |  |
| T21 | Just enough, very tight | hold back | ✅ | ✅ | ✅ |  |
| T22 | May owe a flatmate (Splitwise) | hold back | ✅ | ✅ | ✅ |  |
| T23 | EMI due on payday itself | hold back | ❌ | ✅ | ✅ | Failed: said nothing, though the EMI might go out before the salary. Fixed. |
| T24 | Salary late this month | hold back | ❌ | ✅ | ✅ | Failed: said nothing, though the salary was 3 days late. Fixed. |
| T25 | All payments done; money runs out before payday | main | ➕ | ✅ | ✅ | Added on 30 Nov, replacing a case that repeated T15's rule (a SIP paused instead of a mandate cancelled); it passed its first run. |
