# Jupiter product & regulatory context (researched 27 Nov 2026)

Mark: [U] = unverified (forum, user reports or third-party). Only verified facts are used in the product docs.

## Existing Jupiter features we can integrate with
- **Salary account** (Federal Bank): needs ₹15k+ salary credits; 2 consecutive credits trigger salary detection and unlock loans. https://jupiter.money/pro-salary-account
- **Money tab:** auto-categorised spends, budgets with alerts, upcoming bills, tracking of external credit cards, EMI and credit-score tracking, Account Aggregator link via Finvu (users report sync lag). https://jupiter.money/money
- **Pots:** goal sub-accounts. Sep 2026 added an auto top-up nudge. **Super Pot:** an FD (28d–12m) that can be broken early. https://jupiter.money/pots
- **AutoGrow — not confirmed (30 Nov).** Jupiter's official pages don't show it; only forum posts mention a liquid-fund sweep, and a staff reply says savings accounts have no auto-sweep. Removed from the product; replaced by Jewels (Instant Cash) and liquid-fund redemption. Original note: **AutoGrow** (ex-XtraBoost): sweeps balance above ₹50k into liquid funds; sweeps back, with instant redemption up to ₹1L/day.
- **Magic Spends:** auto-invests on every spend; skipped if the balance is short.
- **UPI:** compliant AutoPay (v3.2.62), bill reminders (v3.2.61), Notification Centre. No dedicated mandate-management screen found.
- **Credit:**
  - Personal loans from 1.33%/month with up to 4% processing fee, via Amica Finance and Credit Saison.
  - **Mini Loan:** 0% interest, repaid within 45 days, a salary-account perk. Cap and fee are inconsistent across sources [U].
  - Loan against mutual funds at 10.5%; Pay-in-3 BNPL (Oct 2026) [U terms].
  - **Edge CSB RuPay card:** 3.75%/month interest, 5% late fee (₹250–2,000).
- **AI:** only a support assistant (v3.2.58). No money coach.

## Business context
- 3M+ users claimed; MAU not public.
- FY24 operating revenue ₹35.85 Cr against a ₹276 Cr loss.
- Amica Finance (NBFC): loan book ₹406 Cr (Jun 2026), FY26 income ₹81.9 Cr. Credit looks like the main revenue engine (inference). Source: ICRA, Jul 2026.

## Regulatory facts
- NACH/e-mandate bounce charges: ₹250–550 + GST per bounce at the bank (Federal: ₹250 first, ₹500 after), plus the lender's bounce/late fee on top.
- E-mandate rule: 24h pre-debit notice with merchant, amount and date (RBI E-mandate Framework 2026).
- NPCI OC-223: all apps must show all of a user's UPI AutoPay mandates; no nudges to port mandates. Rollout partial.
- RBI Digital Lending Directions 2025:
  - Key Facts Statement (KFS) with APR shown before the loan.
  - Cooling-off period of at least 1 day.
  - No unsolicited credit-limit increases.
  - Display must be unbiased and must not push a particular lender.
- Bureaus get updates fortnightly from Jan 2025, so a missed EMI reaches the credit score within about 2–3 weeks.
