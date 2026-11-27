# F · Launch plan (≤ ½ page)

**The one metric:** EMI and AutoPay bounce rate per 1,000 at-risk user-cycles, **treated vs a randomised 10% holdout**. That's the harm the brief names, measured by causal comparison rather than by counting alerts we sent.

**Guardrails (any of these going red means we're hurting people):**
1. **Missed-bounce rate:** debits that bounced after we said SAFE, as a share of SAFE calls. This is constraint 1 made measurable: it counts the times we said "fine" and were wrong.
2. **Credit taken in stress:** Mini Loan uptake among AT_RISK users, treated vs holdout, plus repeat borrowing within 2 cycles. This is how we check that our credit line holds.
3. **Opt-outs and complaints:** turning off notifications or the card, and support tickets that mention the feature, per notified user.

**Who sees it first, and the rollout:**
1. **Shadow mode, 2 salary cycles:** all salary-account users with at least one mandate. We compute states but show nothing, then compare forecasts with what actually cleared or bounced. Gate to move on: missed-bounce rate < 0.5% of SAFE calls and AT_RISK precision ≥ 60%.
2. **Employees + opt-in beta:** in-app card only, no push, no credit option.
3. **5% of eligible users, 10% holdout:** push on, **credit option off**. Bounce impact can then be read without credit mixed in.
4. **Add the credit option as its own experiment arm** (D2 rules). We measure guardrail 2 directly before anyone at scale ever sees it.
5. **25%, then 100%,** each step after a full cycle with all guardrails green.

**Kill criteria (written down before launch):** pause the feature or the arm if any of these happens in a cycle:
- Missed-bounce rate > 1% of SAFE calls.
- Mini Loan uptake among treated AT_RISK users > holdout + 5 percentage points, or repeat borrowing within 2 cycles rises at all.
- > 15% of notified users turn off notifications or the card.
- After 2 cycles at 5%, bounce rate is not at least 10% lower (relative) than the holdout: kill or rethink, don't scale.
