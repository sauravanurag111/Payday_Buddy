# F · Launch plan

**The one metric:** EMI and AutoPay bounce rate per 1,000 at-risk user-cycles, **treated vs a randomised 10% holdout**.

**Adoption:** the user takes a Payday Buddy action that settles the risk **before the debit**: bridge from a Pot, skip a SIP, send less, add an IOU or answer "not sure", ring-fence on salary day, or contact the lender. Opening a notification is engagement, not adoption. **Adoption rate = at-risk users acting before the debit ÷ at-risk users.** It's the leading signal for the metric above.

**Guardrails:**
1. **Missed bounces:** debits that bounced after we said "covered", as a share of "covered" calls.
2. **Credit taken in stress:** Mini Loan uptake among at-risk users, treated vs holdout, plus repeat borrowing within 2 cycles.
3. **Opt-outs and complaints** per notified user.

**Rollout:**
1. **Shadow mode, 2 cycles:** we compute but show nothing, and compare with what actually cleared or bounced. Gate: missed bounces < 0.5% and at-risk precision ≥ 60%.
2. **Employees + opt-in beta:** in-app card only.
3. **5% of eligible users + 10% holdout:** push on, **credit off**.
4. **Credit as its own experiment arm.**
5. **25%, then 100%,** each step after a full cycle with guardrails green.

**Kill criteria (written down before launch):**
- Missed bounces > 1%.
- Mini Loan uptake in treated > holdout + 5 percentage points, or any rise in repeat borrowing.
- More than 15% of notified users opt out.
- No ≥ 10% relative bounce reduction after 2 cycles at 5%.
