# Changelog

## 29 Nov 2026: per-person spending forecast
- **Everyday spending is now forecast per person:** their own average, adjusted for the week of their salary cycle and for weekends vs weekdays. It used to be one flat daily average.
- **Small monthly bills** (electricity, broadband, recharges) are placed on their due dates and kept out of the daily average.
- **The synthetic data now has realistic patterns:** busier weekends, more spending just after salary, and monthly bills.
- **The 25 test cases didn't change, and all 25 still pass.** Some rupee amounts in the app moved. Example: test T02 was "about ₹107 short" and is now "about ₹325 short", because this person spends more at weekends and 28 Nov is a Saturday. The test results spreadsheet (`evals/test-results.xlsx`) shows the new amounts.
- **A failed SIP is now described correctly:** no lender fee and no credit-score hit. For a UPI AutoPay SIP the instalment is just skipped; for a NACH SIP the bank may charge a return fee.

## 28 Nov 2026: first version
- The product, prototype, 25 test cases (first run 18/25, now 25/25) and docs.
