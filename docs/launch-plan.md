# Launch plan

## North Star Metric
**On-time rate of at-risk payments:** of the EMIs, SIPs and AutoPays we flagged as likely to bounce, the share that went through on time. We compare people who have Payday Buddy with a random 10% who don't (the holdout).

**Why this one:**
- **It's the user's outcome.** The user wants one thing: the payment goes through. Alerts sent and cards viewed can rise while bounces stay the same.
- **It only moves if two things are true:** our warning was right *and* the user acted on it. So it rewards accuracy and usefulness together.
- **It's honest about cause.** Comparing with a holdout shows what *we* changed, not what would have happened anyway.
- **Target:** at least 10% fewer bounces than the holdout after 2 salary cycles.

## Input metrics (what drives the North Star)
| Metric | What it means | Why we track it |
|---|---|---|
| **Reach** | Share of eligible users (salary account + at least one mandate) who see a Payday Buddy card in a month | We can't help people who never see it |
| **Accuracy** | Of our "heads up" warnings, how many would really have bounced. Of our "covered" calls, how many really cleared | A wrong warning wastes trust; a wrong "covered" costs money |
| **Adoption** | Share of users who see a card and **interact with it at least once** in a month: tap an option, ask a question, type a reply, open it from a notification, or use the check before paying | Shows the product is useful enough to engage with |
| **Fix rate** | Share of at-risk users who take an action that fixes the risk **before the due date**: borrow from their Pot, skip a SIP, send less, add what they owe, set money aside | The deeper form of adoption. It's what actually prevents the bounce |

## Guardrails (signs we're hurting people)
| Guardrail | Limit | Why: the constraint it protects |
|---|---|---|
| **Wrong "covered":** we said covered and it bounced | under 0.5% of "covered" calls | *Wrong answers cost money*. This is the one mistake we must not make |
| **Credit taken under stress:** Mini Loan use by at-risk users, versus the holdout | no more than 5 points higher; repeat borrowing within 2 months must not rise | *The credit trap*. We must not turn a warning into a loan sale |
| **Alert fatigue:** people turning notifications or the card off, plus complaints | under 15% of people who get a notification | A helper that annoys people gets switched off, and then it can't help |
| **Cost per user** | under ₹2 per month | *The budget*. The rate limits are designed to keep us under it |

## Go-to-market
| Phase | Who | What's on | Goal | Move on when |
|---|---|---|---|---|
| **0. Silent test** (2 salary cycles) | All salary-account users with a mandate | Nothing visible. We work out the answers and compare them with what really happened | Prove we're accurate before anyone sees it | Wrong "covered" < 0.5% and at least 60% of "heads up" calls right |
| **1. Internal** (2 weeks) | Jupiter employees | Home card, questions and the check before paying. No notifications, no loans | Find confusing wording and bugs | No major issues; employees find it useful |
| **2. Beta** (1 cycle) | 5% of eligible users, plus a 10% holdout | Everything, including notifications. **Loans off** | Measure the North Star cleanly, without loans mixed in | At least 10% fewer bounces than the holdout; guardrails green |
| **3. Credit test** (1 cycle) | Half of the beta group | The 0% Mini Loan behind "More options", under the strict rules | See whether showing credit helps or hurts | Credit-under-stress guardrail green |
| **4. Scale** | 25%, then everyone | Everything | Reach | Guardrails stay green at each step |

**How people find it:** a home-screen card under the balance (always there); one notification only when a payment is at risk (at most 2 a month); the check on the UPI pay screen; the salary-day card; and the Money tab's "Upcoming" list. No marketing pushes for loans, ever. Support gets a one-page guide before Phase 2.

## Kill criteria (agreed before launch)
We pause the feature, or the part responsible, if any of these happens in a month:
1. More than 1% of "covered" calls bounce.
2. Mini Loan use by at-risk users is more than 5 points above the holdout, or repeat borrowing rises.
3. More than 15% of people who get a notification switch it off.
4. After 2 cycles at 5%, bounces are not at least 10% lower than in the holdout. Then we rethink rather than scale.
